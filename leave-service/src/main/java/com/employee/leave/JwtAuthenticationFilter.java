
package com.employee.leave;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;

    public JwtAuthenticationFilter(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        String authorizationHeader =
                request.getHeader("Authorization");

        if (authorizationHeader != null
                && authorizationHeader.startsWith("Bearer ")) {

            String token = authorizationHeader.substring(7);

            if (jwtService.isTokenValid(token)) {

                Claims claims = jwtService.extractAllClaims(token);

                String email = claims.getSubject();
                String role = claims.get("role", String.class);

                if (role != null
                        && SecurityContextHolder.getContext()
                                .getAuthentication() == null) {

                    Object employeeIdValue = claims.get("employeeId");
                    Object userIdValue = claims.get("userId");

                    Long employeeId = employeeIdValue instanceof Number
                            ? ((Number) employeeIdValue).longValue()
                            : null;

                    Long userId = userIdValue instanceof Number
                            ? ((Number) userIdValue).longValue()
                            : null;

                    Map<String, Object> userDetails = new HashMap<>();
                    userDetails.put("employeeId", employeeId);
                    userDetails.put("userId", userId);

                    UsernamePasswordAuthenticationToken authentication =
                            new UsernamePasswordAuthenticationToken(
                                    email,
                                    null,
                                    List.of(new SimpleGrantedAuthority(role))
                            );

                    authentication.setDetails(userDetails);

                    SecurityContextHolder.getContext()
                            .setAuthentication(authentication);
                }
            }
        }

        filterChain.doFilter(request, response);
    }
}
