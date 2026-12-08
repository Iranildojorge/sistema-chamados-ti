package br.edu.uea.chamados.domain.model;

import br.edu.uea.chamados.domain.enums.Papel;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "tecnicos")
@Getter
@Setter
@NoArgsConstructor
public class Tecnico extends Usuario {

    @Column(name = "especialidade", nullable = false, length = 120)
    private String especialidade;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "equipe_id", nullable = false)
    private Equipe equipe;

    public Tecnico(String nome, String matricula, String email, String senhaHash, String especialidade, Equipe equipe) {
        super(nome, matricula, email, senhaHash, Papel.TECNICO);
        this.especialidade = especialidade;
        this.equipe = equipe;
    }
}
