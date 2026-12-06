package app.drop.service;

import app.drop.exception.ApiException;
import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class RateLimitService {

    private final Map<String, Bucket> uploadBuckets = new ConcurrentHashMap<>();
    private final Map<String, Bucket> reportBuckets = new ConcurrentHashMap<>();

    public void checkUploadLimit(String ipHash) {
        Bucket bucket = uploadBuckets.computeIfAbsent(ipHash, k ->
                Bucket.builder()
                        .addLimit(Bandwidth.builder()
                                .capacity(15)
                                .refillGreedy(15, Duration.ofMinutes(10))
                                .build())
                        .build()
        );
        if (!bucket.tryConsume(1)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMIT_EXCEEDED",
                    "Muitos envios em pouco tempo. Aguarde alguns minutos e tente novamente.");
        }
    }

    public void checkReportLimit(String ipHash) {
        Bucket bucket = reportBuckets.computeIfAbsent(ipHash, k ->
                Bucket.builder()
                        .addLimit(Bandwidth.builder()
                                .capacity(10)
                                .refillGreedy(10, Duration.ofMinutes(10))
                                .build())
                        .build()
        );
        if (!bucket.tryConsume(1)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMIT_EXCEEDED",
                    "Muitas denúncias em pouco tempo. Tente novamente mais tarde.");
        }
    }
}
