/* Palavras do jogo.
   DICIONARIO: lista usada para sortear a palavra e para mostrar dicas quando o jogador erra.
   (Quem decide se rimou é o motor rima.js, não esta lista.)
   TEMAS: palavras que podem aparecer como desafio em cada tema. */
(function (raiz) {
  'use strict';

  var BLOCOS = [
    // ão
    'coração mão chão irmão razão vilão ladrão multidão canção ilusão paixão visão missão refrão perdão ação sermão união versão tubarão violão milhão feijão portão oração emoção decisão estação geração revolução pressão solidão ambição tradição lição atenção direção sertão patrão capitão cidadão',
    // ar
    'lugar amar sonhar chorar lutar falar andar voar dançar cantar rimar olhar pensar mudar ficar passar ganhar buscar cuidar acordar mar luar altar bar jogar esperar encarar caminhar trabalhar respirar celebrar recomeçar melhorar tocar brilhar gritar sambar curtir',
    // ade
    'verdade saudade cidade liberdade vontade idade felicidade realidade maldade bondade humildade amizade dignidade identidade necessidade qualidade',
    // eiro
    'dinheiro parceiro guerreiro verdadeiro companheiro brasileiro primeiro mensageiro feiticeiro mineiro janeiro cruzeiro violeiro padeiro carteiro barbeiro ligeiro herdeiro pioneiro estrangeiro inteiro cheiro roteiro terreiro',
    // or
    'amor dor calor valor cor suor favor rancor melhor pior maior menor senhor horror motor flor sabor fervor vigor pavor rigor temor ardor clamor',
    // ida / ido
    'vida partida saída ferida bebida comida medida corrida perdida subida vivida sentida caída escondida escolhida atrevida querida sumida descida comprida esquecida vencida proibida batida',
    'sentido partido vivido perdido bandido marido ruído ferido vencido querido atrevido escondido proibido cumprido sumido',
    // ente
    'gente presente quente frente mente diferente ausente sente consciente inocente dente semente doente ardente valente indecente paciente urgente serpente ambiente corrente',
    // ado
    'lado passado cuidado cansado chapado casado dado estado namorado enrolado guardado levado pecado tombado criado fechado pesado machucado parado ligado ocupado sagrado malvado ousado abençoado',
    // ez / er / ir
    'vez talvez rapidez timidez altivez burguês freguês português francês três mês',
    'ver poder querer viver saber ter ser crescer perder esquecer vencer escrever entender acontecer merecer dizer fazer trazer prazer lazer aprender correr morrer sofrer mexer beber comer vender',
    'partir sentir subir vir ouvir sair ir seguir existir resistir insistir sorrir cair construir fugir dormir abrir cumprir decidir conseguir',
    // ou / ó / ô
    'ficou passou chegou falou amou sonhou voou mudou ganhou deixou olhou dançou cantou lutou rimou mostrou provou achou causou quebrou avó avô dó só pó nó cipó robô vovô',
    // eza / esa
    'certeza beleza tristeza firmeza natureza pobreza riqueza grandeza leveza clareza nobreza realeza surpresa defesa mesa presa reza acesa princesa francesa portuguesa empresa',
    // ina
    'menina esquina rotina cortina sina vitrina gasolina medicina disciplina ruína doutrina nicotina platina mina retina adrenalina',
    // ouro / oro
    'ouro tesouro couro besouro touro estouro vindouro mouro agouro choro coro namoro adoro imploro ignoro decoro',
    // ença / ensa
    'ausência consciência paciência ciência violência experiência inteligência referência resistência existência influência essência presença sentença doença crença diferença licença ofensa imensa intensa pensa dispensa compensa recompensa descrença',
    // ança
    'esperança lembrança criança mudança confiança dança balança herança vingança cobrança aliança segurança andança bonança semelhança cansa mansa',
    // ino
    'destino menino hino fino sino ensino divino peregrino felino genuíno ladino clandestino assassino matutino',
    // ia (tônica no i)
    'dia alegria poesia magia melancolia sabedoria rebeldia valentia covardia fantasia harmonia agonia energia euforia utopia ironia maresia maioria travessia companhia ousadia teimosia sinfonia queria sabia dizia fazia tia guia',
    // io
    'rio frio vazio tio navio fio desafio assobio arrepio sorrio vadio sombrio bravio',
    // ua
    'rua lua crua nua sua tua flutua continua atua',
    // oso
    'gostoso perigoso maravilhoso famoso ansioso glorioso orgulhoso teimoso vaidoso silencioso cheiroso carinhoso poderoso religioso gostosa preciosa vaidosa',
    // inho
    'caminho carinho sozinho vizinho ninho espinho passarinho cantinho pouquinho mansinho bonitinho baixinho',
    // ela
    'janela bela favela panela tela vela cela aquarela novela sequela capela tabela donzela sentinela estrela passarela',
    // eito
    'objeto concreto respeito direito perfeito aceito defeito jeito peito leito efeito eleito suspeito estreito',
    // eta
    'planeta caneta careta silhueta trombeta bicicleta dieta poeta profeta atleta cometa',
    // ura
    'loucura ternura cintura altura procura cura doçura aventura literatura amargura ditadura mistura pintura costura formosura tortura candura fartura bravura frescura',
    // uro
    'futuro escuro muro seguro duro puro maduro impuro juro apuro obscuro',
    // alma
    'calma alma palma salma espalma',
    // ada
    'estrada madrugada namorada jornada calçada parada balada chamada caminhada passada cilada pancada piada sacada nada fada cada jogada empada',
    // ito
    'grito bonito aflito escrito infinito maldito finito mito perito apito bendito esquisito conflito delito atrito dito',
    // ome
    'nome fome some come consome tome dome assome renome',
    // anto
    'canto tanto santo manto espanto encanto quanto pranto quebranto',
    // ime
    'crime rime sublime oprime exprime reprime imprime unânime',
    // onde
    'onde esconde responde bonde longe monge sonde',
    // undo
    'mundo fundo segundo profundo vagabundo imundo moribundo fecundo rotundo',
    // aço / asso
    'abraço laço espaço traço aço cansaço palhaço pedaço bagaço passo fracasso compasso escasso',
    // aso
    'caso vaso raso atraso acaso ocaso prazo',
    // aça / asa
    'ameaça graça fumaça praça massa raça caça taça passa traça vidraça cachaça desgraça casa asa brasa rasa',
    // elho
    'velho joelho espelho conselho vermelho coelho aparelho artelho orelha abelha ovelha centelha sobrancelha velha telha vermelha',
    // alho
    'trabalho baralho atalho agasalho falho navalha malha batalha muralha toalha migalha palha',
    // uta
    'luta escuta fruta bruta disputa permuta labuta minuta gruta',
    // ória
    'vitória história glória memória trajetória escória notória vanglória',
    // esso / eço
    'sucesso processo progresso acesso excesso regresso ingresso congresso preço começo tropeço endereço apreço adereço',
    // esta
    'festa resta testa floresta fresta besta cesta seresta',
    // e (tônico)
    'você rolê café pé fé até maré chulé jacaré mané qualé bebê crê vê lê dê',
    // ejo
    'beijo desejo ensejo lampejo harpejo sobejo',
    // iso
    'riso sorriso paraíso aviso preciso improviso siso narciso liso friso juízo',
    // uz
    'luz cruz capuz produz conduz reduz seduz Jesus',
    // oite
    'noite açoite biscoite coiote',
    // ai / ei / oi
    'pai vai sai cai trai atrai samurai carai',
    'rei lei sei dei fiz amei passei cheguei toquei mandei',
    'foi oi boi herói dói constrói destrói'
  ];

  var DICIONARIO = [];
  BLOCOS.forEach(function (b) {
    b.split(/\s+/).forEach(function (p) { if (p) DICIONARIO.push(p); });
  });

  // Palavras que podem sair como desafio em cada tema.
  var TEMAS = {
    livre: {
      nome: 'Livre',
      frase: 'De tudo um pouco.',
      palavras: null // junta todas as outras
    },
    quebrada: {
      nome: 'Quebrada',
      frase: 'Rua, corre, esquina e madrugada.',
      palavras: 'rua favela bonde chão irmão mundo noite madrugada esquina sozinho caminho gente verdade vida ladrão cidade estrada calçada vilão sertão patrão sorrir futuro escuro muro'
    },
    amor: {
      nome: 'Amor e saudade',
      frase: 'O que o peito segura.',
      palavras: 'amor saudade coração olhar paixão beijo desejo menina carinho calma alma perdão lembrança esperança sorriso paraíso lua luz dança fé beleza tristeza ternura'
    },
    grana: {
      nome: 'Grana e corre',
      frase: 'Trabalho, meta, suor e vitória.',
      palavras: 'dinheiro parceiro ouro trabalho batalha atalho luta vitória história sucesso começo preço suor valor poder vencer correr guerreiro futuro seguro'
    },
    role: {
      nome: 'Rolê',
      frase: 'Noite, festa, bebida e batida.',
      palavras: 'noite festa balada batida bebida você rolê café maré dança paixão cheiro gostoso perigoso mansinho onde bonde luz beijo'
    }
  };

  raiz.PALAVRAS = { DICIONARIO: DICIONARIO, TEMAS: TEMAS };
  if (typeof module !== 'undefined' && module.exports) module.exports = raiz.PALAVRAS;
})(typeof window !== 'undefined' ? window : globalThis);
