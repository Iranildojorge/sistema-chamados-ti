package br.edu.uea.chamados.domain.model;

import br.edu.uea.chamados.domain.enums.Papel;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "atendentes")
@Getter
@Setter
@NoArgsConstructor
public class Atendente extends Usuario {

    @Column(name = "ramal", length = 30)
    private String ramal;

    public Atendente(String nome, String matricula, String email, String senhaHash, String ramal) {
        super(nome, matricula, email, senhaHash, Papel.ATENDENTE);
        this.ramal = ramal;
    }
}
