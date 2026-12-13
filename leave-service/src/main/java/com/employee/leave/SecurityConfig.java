
package com.employee.leave;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http)
            throws Exception {

        http
            .csrf(csrf -> csrf.disable())
            .cors(cors -> {})
            .sessionManagement(session ->
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )
            .authorizeHttpRequests(auth -> auth

                // Employees and admins can apply for leave
                .requestMatchers(HttpMethod.POST, "/api/leaves")
                .hasAnyRole("ADMIN", "EMPLOYEE")

                // Only admins can view all leaves
                .requestMatchers(HttpMethod.GET, "/api/leaves")
                .hasRole("ADMIN")

                // Employees and admins can access employee leave endpoint.
                // Ownership will be checked in the controller.
                .requestMatchers(HttpMethod.GET, "/api/leaves/employee/**")
                .hasAnyRole("ADMIN", "EMPLOYEE")

                // Only admins can view leave status and manage leave records
                .requestMatchers("/api/leaves/status/**")
                .hasRole("ADMIN")

                .requestMatchers(HttpMethod.PUT, "/api/leaves/**")
                .hasRole("ADMIN")

                .requestMatchers(HttpMethod.DELETE, "/api/leaves/**")
                .hasRole("ADMIN")

                // Individual leave access will be checked in the controller
                .requestMatchers(HttpMethod.GET, "/api/leaves/**")
                .hasAnyRole("ADMIN", "EMPLOYEE")

                .anyRequest().authenticated()
            )
            .addFilterBefore(
                jwtAuthenticationFilter,
                UsernamePasswordAuthenticationFilter.class
            );

        return http.build();
    }
}
