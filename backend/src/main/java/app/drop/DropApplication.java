package app.drop;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class DropApplication {

    public static void main(String[] args) {
        SpringApplication.run(DropApplication.class, args);
    }
}