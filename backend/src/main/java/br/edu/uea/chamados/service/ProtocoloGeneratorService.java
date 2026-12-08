package br.edu.uea.chamados.service;

import br.edu.uea.chamados.repository.ChamadoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.atomic.AtomicInteger;

@Service
@RequiredArgsConstructor
public class ProtocoloGeneratorService {

    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.BASIC_ISO_DATE;

    private final ChamadoRepository chamadoRepository;
    private final AtomicInteger sequence = new AtomicInteger(0);

    public String gerarProtocoloUnico() {
        String datePart = LocalDate.now().format(DATE_FORMATTER);

        for (int tentativa = 0; tentativa < 20; tentativa++) {
            int seq = sequence.incrementAndGet() % 10000;
            if (seq == 0) {
                seq = sequence.incrementAndGet() % 10000;
            }
            String candidato = "CH-%s-%04d".formatted(datePart, seq);
            if (!chamadoRepository.existsByProtocolo(candidato)) {
                return candidato;
            }
        }

        // Fallback seguro em caso de colisão com massa pré-populada
        String candidato;
        do {
            int randomPart = ThreadLocalRandom.current().nextInt(100000, 999999);
            candidato = "CH-%s-%d".formatted(datePart, randomPart);
        } while (chamadoRepository.existsByProtocolo(candidato));
        return candidato;
    }
}
