package app.drop.controller;

import app.drop.config.DropProperties;
import app.drop.dto.CreateTransferResponse;
import app.drop.dto.TransferDetailsResponse;
import app.drop.repository.TransferReportRepository;
import app.drop.service.RateLimitService;
import app.drop.service.SecurityHelper;
import app.drop.service.TransferService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/transfers")
public class TransferController {

    private final TransferService transferService;
    private final TransferReportRepository transferReportRepository;
    private final RateLimitService rateLimitService;
    private final SecurityHelper securityHelper;
    private final DropProperties properties;

    public TransferController(
            TransferService transferService,
            TransferReportRepository transferReportRepository,
            RateLimitService rateLimitService,
            SecurityHelper securityHelper,
            DropProperties properties) {
        this.transferService = transferService;
        this.transferReportRepository = transferReportRepository;
        this.rateLimitService = rateLimitService;
        this.securityHelper = securityHelper;
        this.properties = properties;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<CreateTransferResponse> createTransfer(
            @RequestPart("files") List<MultipartFile> files,
            @RequestParam(value = "expiration", required = false, defaultValue = "24h") String expiration,
            HttpServletRequest request) {

        rateLimitService.checkUploadLimit(hashClientIp(request));
        CreateTransferResponse response = transferService.createTransfer(files, expiration);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<TransferDetailsResponse> getTransfer(@PathVariable String id) {
        return ResponseEntity.ok(transferService.getTransferDetails(id));
    }

    @GetMapping("/{id}/files/{fileId}")
    public ResponseEntity<InputStreamResource> downloadFile(
            @PathVariable String id,
            @PathVariable String fileId) {

        TransferService.DownloadableFile file = transferService.openFileDownload(id, fileId);

        ContentDisposition disposition = ContentDisposition.attachment()
                .filename(file.filename(), StandardCharsets.UTF_8)
                .build();

        MediaType mediaType;
        try {
            mediaType = MediaType.parseMediaType(file.mimeType());
        } catch (Exception e) {
            mediaType = MediaType.APPLICATION_OCTET_STREAM;
        }

        return ResponseEntity.ok()
                .contentType(mediaType)
                .contentLength(file.sizeBytes())
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(new InputStreamResource(file.stream()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTransfer(
            @PathVariable String id,
            @RequestHeader(value = "X-Delete-Token", required = false) String deleteToken) {

        transferService.deleteBySender(id, deleteToken);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/report")
    public ResponseEntity<?> reportTransfer(
            @PathVariable String id,
            HttpServletRequest request) {

        String ipHash = hashClientIp(request);
        if (!transferReportRepository.existsByTransferIdAndReporterIpHash(id, ipHash)) {
            rateLimitService.checkReportLimit(ipHash);
        }
        transferService.reportTransfer(id, ipHash);

        return ResponseEntity.ok(Map.of(
                "reported", true,
                "message", "Denúncia registrada com sucesso."
        ));
    }

    private String hashClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        String ip = (forwarded != null && !forwarded.isBlank())
                ? forwarded.split(",")[0].trim()
                : request.getRemoteAddr();
        if (ip == null || ip.isBlank()) {
            ip = "unknown";
        }
        return securityHelper.sha256(ip + ":" + properties.getSecurity().getIpSalt());
    }
}