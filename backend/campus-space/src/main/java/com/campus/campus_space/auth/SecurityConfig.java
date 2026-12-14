package com.campus.campus_space.auth;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.http.HttpMethod;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;

    public SecurityConfig(JwtAuthFilter jwtAuthFilter) {
        this.jwtAuthFilter = jwtAuthFilter;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .cors(cors -> cors.configure(http))
            .sessionManagement(session ->
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/auth/**").permitAll()
                .requestMatchers("/error").permitAll()
                .requestMatchers("/api/admin/**").hasAnyRole("ADMIN", "SUPER_ADMIN")

                // ---------- News ----------
                .requestMatchers(HttpMethod.POST, "/api/news").hasAnyRole("ADMIN", "SUPER_ADMIN", "STAFF")
                .requestMatchers("/api/news/**").authenticated()

                // ---------- Events ----------
                .requestMatchers(HttpMethod.POST, "/api/events").hasAnyRole("ADMIN", "SUPER_ADMIN", "STAFF")
                .requestMatchers("/api/events/**").authenticated()

                // ---------- Places (Directory) ----------
                .requestMatchers(HttpMethod.POST, "/api/places").hasAnyRole("ADMIN", "SUPER_ADMIN", "STAFF")
                .requestMatchers(HttpMethod.PUT, "/api/places/**").hasAnyRole("ADMIN", "SUPER_ADMIN", "STAFF")
                .requestMatchers(HttpMethod.DELETE, "/api/places/**").hasAnyRole("ADMIN", "SUPER_ADMIN", "STAFF")
                .requestMatchers("/api/places/**").authenticated()

                // ---------- Directory (People) ----------
                .requestMatchers("/api/directory/**").authenticated()

                // ---------- Other features ----------
                .requestMatchers("/api/community/**").authenticated()
                .requestMatchers("/api/marketplace/**").authenticated()
                .requestMatchers("/api/study-groups/**").authenticated()

                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class)
            .httpBasic(httpBasic -> httpBasic.disable())
            .formLogin(formLogin -> formLogin.disable());

        return http.build();
    }
}