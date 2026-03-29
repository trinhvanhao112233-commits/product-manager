package com.example.productmanagerapi;

import com.example.productmanagerapi.entity.User;
import com.example.productmanagerapi.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.security.crypto.password.PasswordEncoder;

@SpringBootApplication
public class ProductManagerApiApplication {

	public static void main(String[] args) {
		SpringApplication.run(ProductManagerApiApplication.class, args);
	}

	@Bean
	CommandLineRunner run(UserRepository userRepository, PasswordEncoder passwordEncoder) {
		return args -> {
			if (!userRepository.existsByUsername("admin")) {
				User admin = User.builder()
						.name("Quản trị viên")
						.username("admin")
						.password(passwordEncoder.encode("admin123"))
						.role("admin")
						.build();
				userRepository.save(admin);
			}
			if (!userRepository.existsByUsername("nva")) {
				User employee = User.builder()
						.name("Trần Văn Demo")
						.username("nva")
						.password(passwordEncoder.encode("123"))
						.role("employee")
						.build();
				userRepository.save(employee);
			}
		};
	}

}
