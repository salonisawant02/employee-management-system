
package com.employee.auth;

public class AdminEmployeeResponse {

    private String message;
    private Long userId;
    private Integer employeeId;
    private String name;
    private String email;
    private String role;
    private String temporaryPassword;

    public AdminEmployeeResponse(
            String message,
            Long userId,
            Integer employeeId,
            String name,
            String email,
            String role,
            String temporaryPassword) {

        this.message = message;
        this.userId = userId;
        this.employeeId = employeeId;
        this.name = name;
        this.email = email;
        this.role = role;
        this.temporaryPassword = temporaryPassword;
    }

    public String getMessage() {
        return message;
    }

    public Long getUserId() {
        return userId;
    }

    public Integer getEmployeeId() {
        return employeeId;
    }

    public String getName() {
        return name;
    }

    public String getEmail() {
        return email;
    }

    public String getRole() {
        return role;
    }

    public String getTemporaryPassword() {
        return temporaryPassword;
    }
}
