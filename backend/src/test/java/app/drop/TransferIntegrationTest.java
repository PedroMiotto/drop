package app.drop;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.nio.charset.StandardCharsets;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class TransferIntegrationTest {

    @TempDir
    static Path tempStorageDir;

    @DynamicPropertySource
    static void registerProps(DynamicPropertyRegistry registry) {
        registry.add("drop.storage.type", () -> "local");
        registry.add("drop.storage.local-dir", () -> tempStorageDir.toString());
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void fullUploadDownloadAndSenderDeleteFlow() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "files", "hello.txt", "text/plain", "Ola Drop!".getBytes(StandardCharsets.UTF_8)
        );

        // 1. Upload
        MvcResult uploadRes = mockMvc.perform(multipart("/api/transfers")
                        .file(file)
                        .param("expiration", "1h"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.deleteToken").isNotEmpty())
                .andReturn();

        JsonNode json = objectMapper.readTree(uploadRes.getResponse().getContentAsString());
        String transferId = json.get("id").asText();
        String deleteToken = json.get("deleteToken").asText();
        String fileId = json.get("files").get(0).get("id").asText();

        // 2. Get metadata
        mockMvc.perform(get("/api/transfers/{id}", transferId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fileCount").value(1));

        // 3. Download file
        mockMvc.perform(get("/api/transfers/{id}/files/{fileId}", transferId, fileId))
                .andExpect(status().isOk())
                .andExpect(content().string("Ola Drop!"));

        // 4. Delete with wrong token -> 403
        mockMvc.perform(delete("/api/transfers/{id}", transferId)
                        .header("X-Delete-Token", "wrong-token"))
                .andExpect(status().isForbidden());

        // 5. Delete with valid token -> 204
        mockMvc.perform(delete("/api/transfers/{id}", transferId)
                        .header("X-Delete-Token", deleteToken))
                .andExpect(status().isNoContent());

        // 6. Access after delete -> 410 Gone
        mockMvc.perform(get("/api/transfers/{id}", transferId))
                .andExpect(status().isGone());
    }

    @Test
    void shouldBlockTransferAfterTwoReportsFromDistinctIps() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "files", "doc.txt", "text/plain", "Teste denuncia".getBytes(StandardCharsets.UTF_8)
        );

        MvcResult uploadRes = mockMvc.perform(multipart("/api/transfers").file(file))
                .andExpect(status().isCreated())
                .andReturn();

        String transferId = objectMapper.readTree(uploadRes.getResponse().getContentAsString()).get("id").asText();

        // First report (IP 1) -> still active
        mockMvc.perform(post("/api/transfers/{id}/report", transferId)
                        .header("X-Forwarded-For", "10.0.0.1"))
                .andExpect(status().isOk());

        // Duplicate report from same IP -> still active
        mockMvc.perform(post("/api/transfers/{id}/report", transferId)
                        .header("X-Forwarded-For", "10.0.0.1"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/transfers/{id}", transferId))
                .andExpect(status().isOk());

        // Second distinct IP -> blocks transfer
        mockMvc.perform(post("/api/transfers/{id}/report", transferId)
                        .header("X-Forwarded-For", "10.0.0.2"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/transfers/{id}", transferId))
                .andExpect(status().isGone());
    }
}
