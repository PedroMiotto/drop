package app.drop.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@ConfigurationProperties(prefix = "drop")
public class DropProperties {

    private Limits limits = new Limits();
    private Storage storage = new Storage();
    private Security security = new Security();

    public static class Limits {
        private int maxFiles = 10;
        private long maxFileSizeBytes = 52_428_800L;
        private long maxTransferSizeBytes = 104_857_600L;

        public int getMaxFiles() { return maxFiles; }
        public void setMaxFiles(int maxFiles) { this.maxFiles = maxFiles; }

        public long getMaxFileSizeBytes() { return maxFileSizeBytes; }
        public void setMaxFileSizeBytes(long maxFileSizeBytes) { this.maxFileSizeBytes = maxFileSizeBytes; }

        public long getMaxTransferSizeBytes() { return maxTransferSizeBytes; }
        public void setMaxTransferSizeBytes(long maxTransferSizeBytes) { this.maxTransferSizeBytes = maxTransferSizeBytes; }
    }

    public static class Storage {
        private String type = "local";
        private String localDir = "./uploads-temp";
        private R2 r2 = new R2();

        public static class R2 {
            private String endpoint;
            private String bucket = "drop-files";
            private String accessKey;
            private String secretKey;

            public String getEndpoint() { return endpoint; }
            public void setEndpoint(String endpoint) { this.endpoint = endpoint; }

            public String getBucket() { return bucket; }
            public void setBucket(String bucket) { this.bucket = bucket; }

            public String getAccessKey() { return accessKey; }
            public void setAccessKey(String accessKey) { this.accessKey = accessKey; }

            public String getSecretKey() { return secretKey; }
            public void setSecretKey(String secretKey) { this.secretKey = secretKey; }
        }

        public String getType() { return type; }
        public void setType(String type) { this.type = type; }

        public String getLocalDir() { return localDir; }
        public void setLocalDir(String localDir) { this.localDir = localDir; }

        public R2 getR2() { return r2; }
        public void setR2(R2 r2) { this.r2 = r2; }
    }

    public static class Security {
        private List<String> corsAllowedOrigins = List.of("http://localhost:5500", "http://127.0.0.1:5500", "http://localhost:8080");
        private String ipSalt = "drop-local-dev-salt";
        private int reportsToBlock = 2;

        public List<String> getCorsAllowedOrigins() { return corsAllowedOrigins; }
        public void setCorsAllowedOrigins(List<String> corsAllowedOrigins) { this.corsAllowedOrigins = corsAllowedOrigins; }

        public String getIpSalt() { return ipSalt; }
        public void setIpSalt(String ipSalt) { this.ipSalt = ipSalt; }

        public int getReportsToBlock() { return reportsToBlock; }
        public void setReportsToBlock(int reportsToBlock) { this.reportsToBlock = reportsToBlock; }
    }

    public Limits getLimits() { return limits; }
    public void setLimits(Limits limits) { this.limits = limits; }

    public Storage getStorage() { return storage; }
    public void setStorage(Storage storage) { this.storage = storage; }

    public Security getSecurity() { return security; }
    public void setSecurity(Security security) { this.security = security; }
}
