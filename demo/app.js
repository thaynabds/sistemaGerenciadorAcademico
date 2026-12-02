(() => {
  'use strict';
  const CHAVE = 'sistema-academico-demo-v1';
  let db = carregar();

  function carregar() {
    try {
      const d = JSON.parse(localStorage.getItem(CHAVE));
      if (d) return d;
    } catch (e) { /* começa vazio */ }
    return { alunos: {}, professores: {}, disciplinas: {}, matriculas: [] };
  }
  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(db)); } catch (e) { /* sem persistência */ }
  }

  // Mesmas regras das classes de serviço do projeto Java.
  function texto(valor, mensagem, max) {
    const limpo = String(valor || '').trim();
    if (!limpo) throw new Error(mensagem);
    if (max && limpo.length > max) throw new Error('Use no máximo ' + max + ' caracteres. ' + mensagem);
    return limpo;
  }
  const temAlunoMatriculado = (mat) => db.matriculas.some((m) => m.alunoMatricula === mat);
  const temMatriculaNaDisciplina = (cod) => db.matriculas.some((m) => m.disciplinaCodigo === cod);
  const disciplinasDoProfessor = (mat) => Object.values(db.disciplinas).filter((d) => d.professorMatricula === mat);

  const acoes = {
    aluno(dados) {
      const a = {
        matricula: texto(dados.matricula, 'Informe a matrícula.', 255),
        nome: texto(dados.nome, 'Informe o nome.', 100),
        celular: texto(dados.celular, 'Informe o celular.', 15),
        idade: parseInt(dados.idade, 10),
      };
      if (!/^\d+$/.test(String(dados.idade).trim()) || a.idade < 1 || a.idade > 150) throw new Error('Informe uma idade válida.');
      if (db.alunos[a.matricula]) throw new Error('Já existe um aluno com essa matrícula.');
      db.alunos[a.matricula] = a;
      return 'Aluno cadastrado.';
    },
    professor(dados) {
      const p = {
        matricula: texto(dados.matricula, 'Informe a matrícula.', 32),
        nome: texto(dados.nome, 'Informe o nome.', 100),
        telefone: texto(dados.telefone, 'Informe o telefone.', 15),
      };
      if (db.professores[p.matricula]) throw new Error('Já existe um professor com essa matrícula.');
      db.professores[p.matricula] = p;
      return 'Professor cadastrado.';
    },
    disciplina(dados) {
      const d = {
        codigo: texto(dados.codigo, 'Informe o código.', 32),
        nome: texto(dados.nome, 'Informe o nome.', 100),
        cargaHoraria: texto(dados.cargaHoraria, 'Informe a carga horária.'),
        professorMatricula: texto(dados.professorMatricula, 'Informe a matrícula do professor.'),
      };
      if (!/^[1-9]\d{0,3}$/.test(d.cargaHoraria)) throw new Error('A carga horária deve ser um número inteiro positivo.');
      if (!db.professores[d.professorMatricula]) throw new Error('Professor não encontrado.');
      if (db.disciplinas[d.codigo]) throw new Error('Já existe uma disciplina com esse código.');
      db.disciplinas[d.codigo] = d;
      return 'Disciplina cadastrada.';
    },
    matricula(dados) {
      const aluno = String(dados.alunoMatricula || '');
      const disc = String(dados.disciplinaCodigo || '');
      if (!db.alunos[aluno]) throw new Error('Aluno não encontrado.');
      if (!db.disciplinas[disc]) throw new Error('Disciplina não encontrada.');
      if (db.matriculas.some((m) => m.alunoMatricula === aluno && m.disciplinaCodigo === disc)) throw new Error('O aluno já está matriculado nesta disciplina.');
      db.matriculas.push({ alunoMatricula: aluno, disciplinaCodigo: disc, data: new Date().toLocaleDateString('pt-BR') });
      return 'Matrícula realizada.';
    },
  };

  const excluir = {
    aluno(mat) {
      if (temAlunoMatriculado(mat)) throw new Error('Não é possível excluir o aluno: ele possui matrículas. Cancele as matrículas primeiro.');
      delete db.alunos[mat];
    },
    professor(mat) {
      if (disciplinasDoProfessor(mat).length) throw new Error('Não é possível excluir o professor: ele é responsável por disciplinas.');
      delete db.professores[mat];
    },
    disciplina(cod) {
      if (temMatriculaNaDisciplina(cod)) throw new Error('Não é possível excluir a disciplina: existem alunos matriculados.');
      delete db.disciplinas[cod];
    },
    matricula(i) { db.matriculas.splice(i, 1); },
  };

  function msg(nome, texto, tipo) {
    const el = document.querySelector('[data-msg="' + nome + '"]');
    el.textContent = texto; el.className = 'demo-msg ' + (tipo || '');
  }

  function item(texto, botaoTexto, aoClicar) {
    const li = document.createElement('li');
    const span = document.createElement('span'); span.textContent = texto;
    const b = document.createElement('button'); b.type = 'button'; b.textContent = botaoTexto;
    b.addEventListener('click', aoClicar);
    li.append(span, b);
    return li;
  }

  function preencherSelect(select, opcoes, vazio) {
    select.replaceChildren();
    if (!opcoes.length) { const o = document.createElement('option'); o.textContent = vazio; o.value = ''; select.append(o); return; }
    for (const [valor, rotulo] of opcoes) { const o = document.createElement('option'); o.value = valor; o.textContent = rotulo; select.append(o); }
  }

  function desenhar() {
    const la = document.getElementById('lista-alunos'); la.replaceChildren();
    Object.values(db.alunos).forEach((a) => la.append(item(a.nome + ' · matrícula ' + a.matricula + ' · ' + a.idade + ' anos · ' + a.celular, 'Excluir', () => {
      try { excluir.aluno(a.matricula); salvar(); desenhar(); msg('aluno', 'Aluno excluído.', 'ok'); } catch (e) { msg('aluno', e.message, 'erro'); }
    })));
    const lp = document.getElementById('lista-professores'); lp.replaceChildren();
    Object.values(db.professores).forEach((p) => lp.append(item(p.nome + ' · matrícula ' + p.matricula + ' · ' + p.telefone, 'Excluir', () => {
      try { excluir.professor(p.matricula); salvar(); desenhar(); msg('professor', 'Professor excluído.', 'ok'); } catch (e) { msg('professor', e.message, 'erro'); }
    })));
    const ld = document.getElementById('lista-disciplinas'); ld.replaceChildren();
    Object.values(db.disciplinas).forEach((d) => {
      const prof = db.professores[d.professorMatricula];
      ld.append(item(d.codigo + ' · ' + d.nome + ' · ' + d.cargaHoraria + ' h · prof. ' + (prof ? prof.nome : '—'), 'Excluir', () => {
        try { excluir.disciplina(d.codigo); salvar(); desenhar(); msg('disciplina', 'Disciplina excluída.', 'ok'); } catch (e) { msg('disciplina', e.message, 'erro'); }
      }));
    });
    const lm = document.getElementById('lista-matriculas'); lm.replaceChildren();
    db.matriculas.forEach((m, i) => {
      const a = db.alunos[m.alunoMatricula]; const d = db.disciplinas[m.disciplinaCodigo];
      lm.append(item((a ? a.nome : m.alunoMatricula) + ' → ' + (d ? d.nome : m.disciplinaCodigo) + ' · desde ' + m.data, 'Cancelar', () => {
        excluir.matricula(i); salvar(); desenhar(); msg('matricula', 'Matrícula cancelada.', 'ok');
      }));
    });
    preencherSelect(document.querySelector('#form-disciplina select[name=professorMatricula]'), Object.values(db.professores).map((p) => [p.matricula, p.nome]), 'Cadastre um professor antes');
    preencherSelect(document.querySelector('#form-matricula select[name=alunoMatricula]'), Object.values(db.alunos).map((a) => [a.matricula, a.nome]), 'Cadastre um aluno antes');
    preencherSelect(document.querySelector('#form-matricula select[name=disciplinaCodigo]'), Object.values(db.disciplinas).map((d) => [d.codigo, d.nome]), 'Cadastre uma disciplina antes');
  }

  function enviar(form, nome, tipo) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      try {
        const dados = Object.fromEntries(new FormData(form).entries());
        const resposta = acoes[tipo](dados);
        salvar(); form.reset(); msg(nome, resposta, 'ok'); desenhar();
      } catch (erro) { msg(nome, erro.message, 'erro'); }
    });
  }
  enviar(document.getElementById('form-aluno'), 'aluno', 'aluno');
  enviar(document.getElementById('form-professor'), 'professor', 'professor');
  enviar(document.getElementById('form-disciplina'), 'disciplina', 'disciplina');
  enviar(document.getElementById('form-matricula'), 'matricula', 'matricula');

  document.querySelectorAll('[data-aba]').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('[data-aba]').forEach((x) => x.className = 'botao secundario');
    b.className = 'botao';
    document.querySelectorAll('.aba').forEach((s) => { s.hidden = s.id !== 'aba-' + b.dataset.aba; });
  }));

  document.getElementById('zerar').addEventListener('click', () => {
    if (!confirm('Apagar todos os cadastros desta demonstração neste navegador?')) return;
    db = { alunos: {}, professores: {}, disciplinas: {}, matriculas: [] }; salvar(); desenhar();
  });

  desenhar();
})();
