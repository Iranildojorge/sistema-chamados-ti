package br.edu.uea.chamados.dto.common;

public record FieldValidationError(
        String field,
        String message
) {
}
