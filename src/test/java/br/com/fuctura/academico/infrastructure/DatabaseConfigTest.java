package br.com.fuctura.academico.infrastructure;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Map;
import java.util.Properties;

import org.junit.jupiter.api.Test;

/** Escolha do banco: H2 em memória pelo perfil, PostgreSQL pelo ambiente ou pelo arquivo, nunca sem senha. */
class DatabaseConfigTest {

    @Test
    void perfilH2UsaBancoEmMemoriaSemSenha() {
        DatabaseConfig config = DatabaseConfig.montar(Map.of("DB_PROFILE", "h2"), new Properties());
        assertTrue(config.getUrl().startsWith("jdbc:h2:mem:"));
        assertEquals("sa", config.getUsuario());
    }

    @Test
    void ambienteTemPrioridadeSobreOArquivo() {
        Properties arquivo = new Properties();
        arquivo.setProperty("db.url", "jdbc:postgresql://arquivo:5432/academico");
        arquivo.setProperty("db.password", "do-arquivo");
        DatabaseConfig config = DatabaseConfig.montar(
                Map.of("DB_URL", "jdbc:postgresql://ambiente:5432/academico", "DB_PASSWORD", "do-ambiente"), arquivo);
        assertEquals("jdbc:postgresql://ambiente:5432/academico", config.getUrl());
        assertEquals("do-ambiente", config.getSenha());
        assertEquals("postgres", config.getUsuario());
    }

    @Test
    void postgresSemSenhaNaoSobe() {
        IllegalStateException erro = assertThrows(IllegalStateException.class,
                () -> DatabaseConfig.montar(Map.of(), new Properties()));
        assertTrue(erro.getMessage().contains("Senha do PostgreSQL"));
    }
}
