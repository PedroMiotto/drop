package app.drop.service;

import app.drop.config.DropProperties;
import app.drop.domain.*;
import app.drop.dto.CreateTransferResponse;
import app.drop.dto.TransferDetailsResponse;
import app.drop.dto.TransferFileDto;
import app.drop.exception.ApiException;
import app.drop.repository.TransferReportRepository;
import app.drop.repository.TransferRepository;
import app.drop.storage.FileStorageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Service
public class TransferService {

    private final TransferRepository transferRepository;
    private final TransferReportRepository reportRepository;
    private final FileValidationService validationService;
    private final FileStorageService storageService;
    private final SecurityHelper securityHelper;
    private final DropProperties properties;
    private final Clock clock;

    @Autowired
    public TransferService(
            TransferRepository transferRepository,
            TransferReportRepository reportRepository,
            FileValidationService validationService,
            FileStorageService storageService,
            SecurityHelper securityHelper,
            DropProperties properties) {
        this(transferRepository, reportRepository, validationService, storageService, securityHelper, properties, Clock.systemUTC());
    }

    public TransferService(
            TransferRepository transferRepository,
            TransferReportRepository reportRepository,
            FileValidationService validationService,
            FileStorageService storageService,
            SecurityHelper securityHelper,
            DropProperties properties,
            Clock clock) {
        this.transferRepository = transferRepository;
        this.reportRepository = reportRepository;
        this.validationService = validationService;
        this.storageService = storageService;
        this.securityHelper = securityHelper;
        this.properties = properties;
        this.clock = clock;
    }

    @Transactional
    public CreateTransferResponse createTransfer(List<MultipartFile> files, String expirationCode) {
        validationService.validateBatchLimits(files);
        ExpirationOption expOption = ExpirationOption.fromCode(expirationCode);

        List<FileValidationService.ValidatedFile> validatedList = new ArrayList<>();
        for (MultipartFile mf : files) {
            validatedList.add(validationService.validateSingle(mf));
        }

        Instant now = Instant.now(clock);
        String transferId = securityHelper.randomId(10);
        String rawDeleteToken = "del_" + securityHelper.randomId(24);

        Transfer transfer = new Transfer();
        transfer.setId(transferId);
        transfer.setDeleteTokenHash(securityHelper.sha256(rawDeleteToken));
        transfer.setStatus(TransferStatus.ACTIVE);
        transfer.setExpirationOption(expOption.getCode());
        transfer.setExpiresAt(now.plus(expOption.getDuration()));
        transfer.setCreatedAt(now);
        transfer.setReportCount(0);

        long totalBytes = 0;
        List<String> storedKeys = new ArrayList<>();

        try {
            for (int i = 0; i < files.size(); i++) {
                MultipartFile mf = files.get(i);
                FileValidationService.ValidatedFile vf = validatedList.get(i);

                String fileId = securityHelper.randomId(8);
                String storageKey = transferId + "/" + fileId + "_" + securityHelper.randomId(8);
                String safeName = securityHelper.sanitizeFilename(vf.sanitizedName());

                try (InputStream is = mf.getInputStream()) {
                    storageService.store(storageKey, is, vf.sizeBytes(), vf.detectedMimeType());
                }
                storedKeys.add(storageKey);

                TransferFile tf = new TransferFile();
                tf.setId(fileId);
                tf.setOriginalName(safeName);
                tf.setStorageKey(storageKey);
                tf.setMimeType(vf.detectedMimeType());
                tf.setSizeBytes(vf.sizeBytes());

                transfer.addFile(tf);
                totalBytes += vf.sizeBytes();
            }
        } catch (IOException e) {
            storedKeys.forEach(this::deleteStorageKeySafely);
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "STORAGE_ERROR",
                    "Erro ao salvar os arquivos enviados.");
        }

        transfer.setTotalSizeBytes(totalBytes);
        transferRepository.save(transfer);

        List<TransferFileDto> fileDtos = transfer.getFiles().stream()
                .map(f -> new TransferFileDto(f.getId(), f.getOriginalName(), f.getSizeBytes(), f.getMimeType()))
                .toList();

        return new CreateTransferResponse(
                transfer.getId(),
                "/d/" + transfer.getId(),
                rawDeleteToken,
                transfer.getExpiresAt(),
                transfer.getExpirationOption(),
                transfer.getTotalSizeBytes(),
                fileDtos
        );
    }

    @Transactional
    public TransferDetailsResponse getTransferDetails(String id) {
        Transfer transfer = getActiveTransferOrThrow(id);
        List<TransferFileDto> fileDtos = transfer.getFiles().stream()
                .map(f -> new TransferFileDto(f.getId(), f.getOriginalName(), f.getSizeBytes(), f.getMimeType()))
                .toList();

        return new TransferDetailsResponse(
                transfer.getId(),
                transfer.getExpiresAt(),
                transfer.getTotalSizeBytes(),
                fileDtos.size(),
                fileDtos
        );
    }

    public record DownloadableFile(String filename, String mimeType, long sizeBytes, InputStream stream) {}

    @Transactional
    public DownloadableFile openFileDownload(String transferId, String fileId) {
        Transfer transfer = getActiveTransferOrThrow(transferId);
        TransferFile file = transfer.getFiles().stream()
                .filter(f -> f.getId().equals(fileId))
                .findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "FILE_NOT_FOUND",
                        "Arquivo não encontrado nesta transferência."));

        try {
            InputStream stream = storageService.load(file.getStorageKey());
            return new DownloadableFile(file.getOriginalName(), file.getMimeType(), file.getSizeBytes(), stream);
        } catch (IOException e) {
            throw new ApiException(HttpStatus.NOT_FOUND, "FILE_UNAVAILABLE",
                    "O arquivo não está mais disponível no armazenamento.");
        }
    }

    @Transactional
    public void deleteBySender(String transferId, String deleteToken) {
        if (deleteToken == null || deleteToken.isBlank()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "INVALID_DELETE_TOKEN",
                    "Token de exclusão ausente ou inválido.");
        }

        Transfer transfer = transferRepository.findById(transferId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "TRANSFER_NOT_FOUND",
                        "Transferência não encontrada."));

        String providedHash = securityHelper.sha256(deleteToken.trim());
        if (!providedHash.equals(transfer.getDeleteTokenHash())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "INVALID_DELETE_TOKEN",
                    "Token de exclusão inválido.");
        }

        transfer.getFiles().forEach(f -> deleteStorageKeySafely(f.getStorageKey()));
        transfer.setStatus(TransferStatus.DELETED);
        transferRepository.save(transfer);
    }

    @Transactional
    public void reportTransfer(String transferId, String ipHash) {
        Transfer transfer = getActiveTransferOrThrow(transferId);

        if (reportRepository.existsByTransferIdAndReporterIpHash(transferId, ipHash)) {
            return; // Idempotente para o mesmo IP
        }

        Instant now = Instant.now(clock);
        reportRepository.save(new TransferReport(transferId, ipHash, now));

        int updatedCount = transfer.getReportCount() + 1;
        transfer.setReportCount(updatedCount);

        int blockThreshold = Math.max(1, properties.getSecurity().getReportsToBlock());
        if (updatedCount >= blockThreshold) {
            transfer.setStatus(TransferStatus.BLOCKED);
            transfer.getFiles().forEach(f -> deleteStorageKeySafely(f.getStorageKey()));
        }

        transferRepository.save(transfer);
    }

    @Scheduled(fixedDelayString = "900000") // 15 minutos
    @Transactional
    public void cleanupExpiredTransfers() {
        Instant now = Instant.now(clock);
        List<Transfer> stale = transferRepository.findByStatusNotOrExpiresAtBefore(TransferStatus.ACTIVE, now);
        for (Transfer t : stale) {
            t.getFiles().forEach(f -> deleteStorageKeySafely(f.getStorageKey()));
            transferRepository.delete(t);
        }
    }

    private void deleteStorageKeySafely(String storageKey) {
        try {
            storageService.delete(storageKey);
        } catch (RuntimeException ignored) {
            // Rede de segurança: cleanupExpiredTransfers removerá resíduos pendentes
        }
    }

    private Transfer getActiveTransferOrThrow(String id) {
        Transfer transfer = transferRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "TRANSFER_NOT_FOUND",
                        "Transferência não encontrada."));

        if (transfer.getStatus() != TransferStatus.ACTIVE) {
            throw new ApiException(HttpStatus.GONE, "TRANSFER_UNAVAILABLE",
                    "Esta transferência não está mais disponível.");
        }

        Instant now = Instant.now(clock);
        if (transfer.isExpiredAt(now)) {
            transfer.setStatus(TransferStatus.EXPIRED);
            transferRepository.save(transfer);
            throw new ApiException(HttpStatus.GONE, "TRANSFER_EXPIRED",
                    "Esta transferência expirou.");
        }

        return transfer;
    }
}