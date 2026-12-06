package app.drop.domain;

import java.time.Duration;
import java.util.Arrays;

public enum ExpirationOption {
    ONE_HOUR("1h", Duration.ofHours(1)),
    TWENTY_FOUR_HOURS("24h", Duration.ofHours(24)),
    SEVEN_DAYS("7d", Duration.ofDays(7));

    private final String code;
    private final Duration duration;

    ExpirationOption(String code, Duration duration) {
        this.code = code;
        this.duration = duration;
    }

    public String getCode() {
        return code;
    }

    public Duration getDuration() {
        return duration;
    }

    public static ExpirationOption fromCode(String raw) {
        if (raw == null || raw.isBlank()) {
            return TWENTY_FOUR_HOURS;
        }
        return Arrays.stream(values())
                .filter(opt -> opt.code.equalsIgnoreCase(raw.trim()))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException(
                        "Opção de expiração inválida. Use: 1h, 24h ou 7d."
                ));
    }
}