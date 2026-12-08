import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, FormGroup, ValidationErrors, ValidatorFn } from '@angular/forms';
import { ApiErrorResponse, FieldValidationError, NormalizedHttpError } from '../../core/models/common.model';

export const notBlankValidator: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const value = control.value;
  if (typeof value === 'string' && value.length > 0 && value.trim().length === 0) {
    return { whitespace: true };
  }
  return null;
};

function isApiErrorResponse(value: unknown): value is Partial<ApiErrorResponse> {
  return typeof value === 'object' && value !== null && ('message' in value || 'status' in value);
}

export function normalizeHttpError(err: unknown): NormalizedHttpError {
  if (err && typeof err === 'object' && 'isConflict' in err && 'status' in err && 'message' in err) {
    return err as NormalizedHttpError;
  }

  if (err instanceof HttpErrorResponse) {
    const body = isApiErrorResponse(err.error) ? err.error : null;
    const status = err.status;
    const fieldErrors: FieldValidationError[] = Array.isArray(body?.fieldErrors)
      ? body.fieldErrors.filter(
          (item): item is FieldValidationError =>
            typeof item?.field === 'string' && typeof item?.message === 'string'
        )
      : [];

    const fallbackMessages: Record<number, string> = {
      0: 'Não foi possível conectar ao servidor. Verifique se a API está em execução.',
      400: 'Erro de validação nos dados informados.',
      401: 'Credenciais inválidas ou sessão expirada.',
      403: 'Você não possui permissão para executar esta operação.',
      404: 'Recurso não encontrado.',
      409: 'Conflito ao processar a operação. Atualize os dados e tente novamente.',
    };

    const message =
      (typeof body?.message === 'string' && body.message.trim().length > 0
        ? body.message
        : fallbackMessages[status]) ?? 'Erro inesperado ao processar a requisição.';

    return {
      status,
      message,
      fieldErrors,
      isValidation: status === 400,
      isUnauthorized: status === 401,
      isForbidden: status === 403,
      isNotFound: status === 404,
      isConflict: status === 409,
      raw: err,
    };
  }

  return {
    status: 500,
    message: 'Erro inesperado ao processar a requisição.',
    fieldErrors: [],
    isValidation: false,
    isUnauthorized: false,
    isForbidden: false,
    isNotFound: false,
    isConflict: false,
    raw: err,
  };
}

export function applyFieldErrorsToForm(form: FormGroup, fieldErrors: FieldValidationError[]): void {
  for (const item of fieldErrors) {
    const control = form.get(item.field);
    if (control) {
      const currentErrors = control.errors ?? {};
      control.setErrors({ ...currentErrors, serverError: item.message });
      control.markAsTouched();
    }
  }
}

export function getControlErrorMessage(form: FormGroup, controlName: string, label: string): string | null {
  const control = form.get(controlName);
  if (!control || !control.errors || (!control.touched && !control.dirty)) {
    return null;
  }

  const errors = control.errors;
  if (typeof errors['serverError'] === 'string') {
    return errors['serverError'];
  }
  if (errors['required'] || errors['whitespace']) {
    return `${label} é obrigatório(a).`;
  }
  if (errors['email']) {
    return 'Informe um e-mail válido.';
  }
  if (errors['minlength']) {
    const req = errors['minlength'] as { requiredLength: number };
    return `${label} deve conter ao menos ${req.requiredLength} caracteres.`;
  }
  if (errors['maxlength']) {
    const req = errors['maxlength'] as { requiredLength: number };
    return `${label} deve conter no máximo ${req.requiredLength} caracteres.`;
  }
  return `${label} inválido(a).`;
}
