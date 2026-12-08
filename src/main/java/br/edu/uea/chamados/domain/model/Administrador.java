package br.edu.uea.chamados.domain.model;

import br.edu.uea.chamados.domain.enums.Papel;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "administradores")
@Getter
@Setter
@NoArgsConstructor
public class Administrador extends Usuario {

    public Administrador(String nome, String matricula, String email, String senhaHash) {
        super(nome, matricula, email, senhaHash, Papel.ADMIN);
    }
}
