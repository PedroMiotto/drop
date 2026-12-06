package app.drop.config;

import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.io.IOException;

@Configuration
public class WebSecurityConfig implements WebMvcConfigurer {

    private final DropProperties properties;

    public WebSecurityConfig(DropProperties properties) {
        this.properties = properties;
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        String[] origins = properties.getSecurity().getCorsAllowedOrigins().toArray(new String[0]);
        registry.addMapping("/api/**")
                .allowedOrigins(origins)
                .allowedMethods("GET", "POST", "DELETE", "OPTIONS")
                .allowedHeaders("Content-Type", "X-Delete-Token")
                .exposedHeaders("Content-Disposition")
                .maxAge(3600);
    }

    @Bean
    public Filter securityHeadersFilter() {
        return new Filter() {
            @Override
            public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
                    throws IOException, ServletException {
                if (response instanceof HttpServletResponse httpResp) {
                    httpResp.setHeader("X-Content-Type-Options", "nosniff");
                    httpResp.setHeader("X-Frame-Options", "DENY");
                    httpResp.setHeader("Referrer-Policy", "no-referrer");
                }
                chain.doFilter(request, response);
            }
        };
    }
}
