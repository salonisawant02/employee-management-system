
package com.employee.auth;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;

@RestController
@RequestMapping("/api/auth")
public class ProfileController {

    private final UserRepository userRepository;
    private final RestClient restClient;

    public ProfileController(
            UserRepository userRepository,
            @Value("${employee.service.url:http://localhost:8080}") String employeeServiceUrl) {

        this.userRepository = userRepository;
        this.restClient = RestClient.create(employeeServiceUrl);
    }

    @GetMapping("/profile")
    public ResponseEntity<?> getProfile(Authentication authentication) {

        User authenticatedUser = (User) authentication.getPrincipal();

        User user = userRepository.findByEmail(authenticatedUser.getEmail())
                .orElse(null);

        if (user == null) {
            return ResponseEntity.notFound().build();
        }

        Map<String, Object> profile = new LinkedHashMap<>();

        profile.put("userId", user.getId());
        profile.put("employeeId", user.getEmployeeId());
        profile.put("name", user.getName());
        profile.put("email", user.getEmail());
        profile.put("role", user.getRole());

        String role = user.getRole();

        if ("ROLE_ADMIN".equalsIgnoreCase(role)
                || "ADMIN".equalsIgnoreCase(role)) {

            profile.put("employeeDetails", null);
            return ResponseEntity.ok(profile);
        }

        if (user.getEmployeeId() == null) {
            return ResponseEntity.status(404)
                    .body(Map.of("message", "Employee profile not linked"));
        }

        Map<?, ?> employee = restClient.get()
                .uri("/api/employees/{id}", user.getEmployeeId())
                .retrieve()
                .body(Map.class);

        profile.put("employeeDetails", employee);

        return ResponseEntity.ok(profile);
    }
}
