package app.drop.dto;

import java.time.Instant;
import java.util.List;

public record TransferDetailsResponse(
        String id,
        Instant expiresAt,
        long totalSizeBytes,
        int fileCount,
        List<TransferFileDto> files
) {}
