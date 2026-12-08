package br.edu.uea.chamados.domain.model;

import br.edu.uea.chamados.domain.enums.Papel;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "solicitantes")
@Getter
@Setter
@NoArgsConstructor
public class Solicitante extends Usuario {

    @Column(name = "setor", nullable = false, length = 100)
    private String setor;

    @Column(name = "contato", length = 60)
    private String contato;

    public Solicitante(String nome, String matricula, String email, String senhaHash, String setor, String contato) {
        super(nome, matricula, email, senhaHash, Papel.SOLICITANTE);
        this.setor = setor;
        this.contato = contato;
    }
}
