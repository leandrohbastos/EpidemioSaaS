export const defaultQuizConfig = {
  questions: [
    {
      id: 'Q1',
      q: 'A hanseníase tem cura?',
      opts: [
        { v: 'a', l: 'Sim, tem cura.' },
        { v: 'b', l: 'Não tem cura.' },
        { v: 'c', l: 'Só melhora sozinha.' }
      ],
      correct: 'a',
      explain: 'A hanseníase tem cura completa com poliquimioterapia disponível de graça no SUS!'
    },
    {
      id: 'Q2',
      q: 'Como a hanseníase é transmitida?',
      opts: [
        { v: 'a', l: 'Por abraço, aperto de mão ou talheres.' },
        { v: 'b', l: 'Pelo convívio próximo e prolongado com pessoa sem tratamento.' },
        { v: 'c', l: 'Por picada de inseto.' }
      ],
      correct: 'b',
      explain: 'A transmissão é pelas vias aéreas (fala, tosse, espirro) em convívio prolongado com doente sem tratamento.'
    },
    {
      id: 'Q3',
      q: 'Quais partes do corpo são afetadas?',
      opts: [
        { v: 'a', l: 'Estômago e pulmões.' },
        { v: 'b', l: 'Pele e nervos periféricos.' },
        { v: 'c', l: 'Cabelos e unhas.' }
      ],
      correct: 'b',
      explain: 'Afeta a pele (manchas) e os nervos periféricos (dormência, fraqueza).'
    },
    {
      id: 'Q4',
      q: 'O que fazer se moro com alguém que teve hanseníase?',
      opts: [
        { v: 'a', l: 'Ficar em isolamento.' },
        { v: 'b', l: 'Procurar a UBS para exame preventivo.' },
        { v: 'c', l: 'Tomar remédio por conta própria.' }
      ],
      correct: 'b',
      explain: 'Todos os contatos devem passar por avaliação preventiva na UBS (vigilância de contatos).'
    },
    {
      id: 'Q5',
      q: 'Quem está em tratamento transmite a doença?',
      opts: [
        { v: 'a', l: 'Sim, transmite até o final.' },
        { v: 'b', l: 'Não, logo após a 1ª dose o risco é eliminado.' },
        { v: 'c', l: 'Só transmite para crianças.' }
      ],
      correct: 'b',
      explain: 'Após a primeira dose do tratamento supervisionado, a transmissão é interrompida.'
    }
  ]
};
