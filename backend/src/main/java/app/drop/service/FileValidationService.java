package app.drop.service;

import app.drop.config.DropProperties;
import app.drop.exception.ApiException;
import org.apache.tika.Tika;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class FileValidationService {

    private static final Set<String> BLOCKED_EXTENSIONS = Set.of(
            "exe", "bat", "cmd", "com", "msi", "scr", "pif",
            "vbs", "vbe", "js", "jse", "wsf", "wsh", "ps1", "psm1",
            "sh", "bash", "csh", "ksh", "zsh",
            "dll", "sys", "drv", "cpl", "jar", "app", "deb", "rpm", "apk", "iso", "img", "lnk"
    );

    private static final Set<String> BLOCKED_MIME_PREFIXES_OR_TYPES = Set.of(
            "application/x-msdownload",
            "application/x-msdos-program",
            "application/x-dosexec",
            "application/x-executable",
            "application/x-sharedlib",
            "application/x-sh",
            "application/x-shellscript",
            "application/x-bat",
            "application/x-msi",
            "application/java-archive",
            "application/vnd.microsoft.portable-executable"
    );

    private final DropProperties properties;
    private final Tika tika = new Tika();

    public FileValidationService(DropProperties properties) {
        this.properties = properties;
    }

    public record ValidatedFile(String sanitizedName, String detectedMimeType, long sizeBytes) {}

    public ValidatedFile validateSingle(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "EMPTY_FILE",
                    "Arquivos vazios não são permitidos.");
        }

        long size = file.getSize();
        if (size > properties.getLimits().getMaxFileSizeBytes()) {
            throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "FILE_TOO_LARGE",
                    "O arquivo '" + file.getOriginalFilename() + "' excede o limite de 50 MB.");
        }

        String originalName = file.getOriginalFilename() == null ? "arquivo" : file.getOriginalFilename();
        String ext = extractExtension(originalName);
        if (!ext.isEmpty() && BLOCKED_EXTENSIONS.contains(ext)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "BLOCKED_FILE_TYPE",
                    "Tipo de arquivo bloqueado por segurança: " + originalName);
        }

        String detectedMime;
        try (InputStream is = new BufferedInputStream(file.getInputStream())) {
            detectedMime = tika.detect(is, originalName);
        } catch (IOException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "UNREADABLE_FILE",
                    "Não foi possível ler o arquivo enviado.");
        }

        String normalizedMime = detectedMime == null ? "application/octet-stream" : detectedMime.toLowerCase(Locale.ROOT);
        if (BLOCKED_MIME_PREFIXES_OR_TYPES.contains(normalizedMime)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "BLOCKED_MAGIC_BYTES",
                    "Conteúdo executável ou script bloqueado por segurança: " + originalName);
        }

        return new ValidatedFile(originalName, detectedMime, size);
    }

    public void validateBatchLimits(List<MultipartFile> files) {
        if (files == null || files.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "MISSING_FILES",
                    "Selecione pelo menos 1 arquivo para enviar.");
        }
        if (files.size() > properties.getLimits().getMaxFiles()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "TOO_MANY_FILES",
                    "Limite máximo de " + properties.getLimits().getMaxFiles() + " arquivos por transferência.");
        }
        long totalBytes = files.stream().mapToLong(MultipartFile::getSize).sum();
        if (totalBytes > properties.getLimits().getMaxTransferSizeBytes()) {
            throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "TRANSFER_TOO_LARGE",
                    "O tamanho total excede o limite de 100 MB por transferência.");
        }
    }

    private String extractExtension(String filename) {
        int dot = filename.lastIndexOf('.');
        if (dot < 0 || dot == filename.length() - 1) {
            return "";
        }
        return filename.substring(dot + 1).toLowerCase(Locale.ROOT).trim();
    }
}
