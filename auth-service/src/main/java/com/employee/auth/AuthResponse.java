
package com.employee.auth;

public class AuthResponse {

    private String message;
    private Long id;
    private String name;
    private String email;
    private String token;
    private String role;

    public AuthResponse(String message, Long id, String name, String email) {
        this.message = message;
        this.id = id;
        this.name = name;
        this.email = email;
    }

    public AuthResponse(String message, Long id, String name,
                        String email, String token) {
        this.message = message;
        this.id = id;
        this.name = name;
        this.email = email;
        this.token = token;
    }

    public AuthResponse(String message, Long id, String name,
                        String email, String token, String role) {
        this.message = message;
        this.id = id;
        this.name = name;
        this.email = email;
        this.token = token;
        this.role = role;
    }

    public String getMessage() {
        return message;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getEmail() {
        return email;
    }

    public String getToken() {
        return token;
    }

    public String getRole() {
        return role;
    }
}
