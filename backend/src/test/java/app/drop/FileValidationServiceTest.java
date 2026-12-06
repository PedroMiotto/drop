package app.drop;

import app.drop.config.DropProperties;
import app.drop.exception.ApiException;
import app.drop.service.FileValidationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class FileValidationServiceTest {

    private FileValidationService validationService;

    @BeforeEach
    void setUp() {
        DropProperties props = new DropProperties();
        validationService = new FileValidationService(props);
    }

    @Test
    void shouldAcceptValidTextFile() {
        MockMultipartFile file = new MockMultipartFile(
                "files", "notas.txt", "text/plain", "Conteudo seguro".getBytes(StandardCharsets.UTF_8)
        );
        var result = validationService.validateSingle(file);
        assertEquals("notas.txt", result.sanitizedName());
        assertTrue(result.detectedMimeType().startsWith("text/plain"));
    }

    @Test
    void shouldRejectBlockedExecutableExtension() {
        MockMultipartFile exe = new MockMultipartFile(
                "files", "virus.exe", "application/octet-stream", new byte[]{0x4D, 0x5A, 0x00, 0x00}
        );
        ApiException ex = assertThrows(ApiException.class, () -> validationService.validateSingle(exe));
        assertEquals("BLOCKED_FILE_TYPE", ex.getCode());
    }

    @Test
    void shouldRejectExecutableDisguisedAsPdfViaMagicBytes() {
        // MZ header (Windows PE executable) disguised with .pdf extension
        byte[] mzHeader = new byte[]{0x4D, 0x5A, (byte) 0x90, 0x00, 0x03, 0x00, 0x00, 0x00};
        MockMultipartFile disguised = new MockMultipartFile(
                "files", "fatura.pdf", "application/pdf", mzHeader
        );
        ApiException ex = assertThrows(ApiException.class, () -> validationService.validateSingle(disguised));
        assertEquals("BLOCKED_MAGIC_BYTES", ex.getCode());
    }

    @Test
    void shouldRejectBatchAboveMaxFileCount() {
        MockMultipartFile sample = new MockMultipartFile("files", "a.txt", "text/plain", "ok".getBytes());
        List<org.springframework.web.multipart.MultipartFile> elevenFiles = Collections.nCopies(11, sample);

        ApiException ex = assertThrows(ApiException.class, () -> validationService.validateBatchLimits(elevenFiles));
        assertEquals("TOO_MANY_FILES", ex.getCode());
    }
}
