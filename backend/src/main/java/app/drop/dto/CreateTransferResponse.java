package app.drop.dto;

import java.time.Instant;
import java.util.List;

public record CreateTransferResponse(
        String id,
        String shareUrl,
        String deleteToken,
        Instant expiresAt,
        String expirationOption,
        long totalSizeBytes,
        List<TransferFileDto> files
) {}
