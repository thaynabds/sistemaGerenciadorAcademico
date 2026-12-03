package br.com.fuctura.academico.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import br.com.fuctura.academico.dao.AlunoDAO;
import br.com.fuctura.academico.dao.DisciplinaDAO;
import br.com.fuctura.academico.dao.MatriculaDAO;
import br.com.fuctura.academico.dao.ProfessorDAO;
import br.com.fuctura.academico.entity.Aluno;
import br.com.fuctura.academico.entity.Disciplina;
import br.com.fuctura.academico.entity.Professor;
import br.com.fuctura.academico.infrastructure.ConnectionFactory;
import br.com.fuctura.academico.infrastructure.DatabaseConfig;
import br.com.fuctura.academico.infrastructure.InicializadorBanco;

/** Regras do sistema de ponta a ponta (serviço, DAO e banco), num H2 em memória com o mesmo schema.sql. */
class SistemaAcademicoTest {

    private AlunoService alunos;
    private ProfessorService professores;
    private DisciplinaService disciplinas;
    private MatriculaService matriculas;

    @BeforeEach
    void bancoNovo() {
        String url = "jdbc:h2:mem:t" + UUID.randomUUID().toString().replace("-", "")
                + ";MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1";
        ConnectionFactory conexoes = new ConnectionFactory(new DatabaseConfig(url, "sa", ""));
        new InicializadorBanco(conexoes).aplicar();
        AlunoDAO alunoDao = new AlunoDAO(conexoes);
        ProfessorDAO professorDao = new ProfessorDAO(conexoes);
        DisciplinaDAO disciplinaDao = new DisciplinaDAO(conexoes);
        MatriculaDAO matriculaDao = new MatriculaDAO(conexoes);
        alunos = new AlunoService(alunoDao, matriculaDao);
        professores = new ProfessorService(professorDao, disciplinaDao);
        disciplinas = new DisciplinaService(disciplinaDao, professorDao, matriculaDao);
        matriculas = new MatriculaService(alunoDao, disciplinaDao, matriculaDao);
    }

    private void cadastrarBase() {
        alunos.cadastrar(new Aluno(" A1 ", "Ana", 20, "81999990000"));
        professores.cadastrar(new Professor("P1", "Paulo", "81988880000"));
        disciplinas.cadastrar(new Disciplina("JAVA", "Programação Java", "60", "P1"));
    }

    @Test
    void cadastraAlunoSemEspacosERecusaMatriculaRepetida() {
        alunos.cadastrar(new Aluno(" A1 ", " Ana ", 20, "81999990000"));
        assertEquals("Ana", alunos.buscar("A1").getNome());
        assertThrows(IllegalArgumentException.class, () -> alunos.cadastrar(new Aluno("A1", "Outra", 30, "81911110000")));
    }

    @Test
    void recusaAlunoComIdadeInvalidaOuCamposVazios() {
        assertThrows(IllegalArgumentException.class, () -> alunos.cadastrar(new Aluno("A2", "Bia", 0, "81")));
        assertThrows(IllegalArgumentException.class, () -> alunos.cadastrar(new Aluno("A2", "Bia", 151, "81")));
        assertThrows(IllegalArgumentException.class, () -> alunos.cadastrar(new Aluno("A2", "  ", 20, "81")));
        assertThrows(IllegalArgumentException.class, () -> alunos.cadastrar(new Aluno("A2", "Bia", 20, "8".repeat(16))));
        assertTrue(alunos.listar().isEmpty());
    }

    @Test
    void disciplinaExigeProfessorExistenteECargaHorariaPositiva() {
        professores.cadastrar(new Professor("P1", "Paulo", "81988880000"));
        assertThrows(IllegalArgumentException.class, () -> disciplinas.cadastrar(new Disciplina("BD", "Banco", "40", "NAO-EXISTE")));
        assertThrows(IllegalArgumentException.class, () -> disciplinas.cadastrar(new Disciplina("BD", "Banco", "0", "P1")));
        assertThrows(IllegalArgumentException.class, () -> disciplinas.cadastrar(new Disciplina("BD", "Banco", "quarenta", "P1")));
        disciplinas.cadastrar(new Disciplina("BD", "Banco", "40", "P1"));
        assertEquals("Banco", disciplinas.buscar("BD").getNome());
    }

    @Test
    void matriculaRecusaRepetidaEAparecesNaSituacaoDoAluno() {
        cadastrarBase();
        matriculas.matricular("A1", "JAVA");
        assertThrows(IllegalArgumentException.class, () -> matriculas.matricular("A1", "JAVA"));
        assertThrows(IllegalArgumentException.class, () -> matriculas.matricular("NINGUEM", "JAVA"));
        assertThrows(IllegalArgumentException.class, () -> matriculas.matricular("A1", "NAO-EXISTE"));
        assertEquals(1, matriculas.listarDisciplinasDoAluno("A1").size());
        assertEquals(1, matriculas.listarAlunosDaDisciplina("JAVA").size());
        assertEquals("Paulo", matriculas.situacaoDoAluno("A1").get(0).professor());
        assertEquals(1, matriculas.relatorio().size());
    }

    @Test
    void naoExcluiAlunoDisciplinaOuProfessorEmUsoMasExcluiDepoisDeLiberar() {
        cadastrarBase();
        matriculas.matricular("A1", "JAVA");
        assertThrows(IllegalArgumentException.class, () -> alunos.excluir("A1"));
        assertThrows(IllegalArgumentException.class, () -> disciplinas.excluir("JAVA"));
        assertThrows(IllegalArgumentException.class, () -> professores.excluir("P1"));

        matriculas.cancelar("A1", "JAVA");
        assertThrows(IllegalArgumentException.class, () -> matriculas.cancelar("A1", "JAVA"));
        alunos.excluir("A1");
        disciplinas.excluir("JAVA");
        professores.excluir("P1");
        assertTrue(alunos.listar().isEmpty() && disciplinas.listar().isEmpty() && professores.listar().isEmpty());
    }

    @Test
    void buscaAlunoPorParteDoNomeEAlteraDados() {
        alunos.cadastrar(new Aluno("A1", "Ana Souza", 20, "81999990000"));
        alunos.cadastrar(new Aluno("A2", "Bruno", 22, "81999990001"));
        assertEquals(1, alunos.buscarPorNome("Souza").size());
        alunos.alterar(new Aluno("A1", "Ana Lima", 21, "81999990000"));
        assertEquals("Ana Lima", alunos.buscar("A1").getNome());
        assertThrows(IllegalArgumentException.class, () -> alunos.alterar(new Aluno("NINGUEM", "X", 20, "81")));
    }
}
