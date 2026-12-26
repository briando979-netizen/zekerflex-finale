// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: d65eda878407adef9d2e2ca1de512c5d1407a2bb44aede3c6f61f5229d7d0987
import type { WerkgeverKleinDict } from "@/lib/i18n/werkgeverklein";
import type { DiepDeelsLijst } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "pt",
  "gemaakt": "2026-12-26T00:21:38.091Z",
  "model": "claude-sonnet-5-5",
  "bladeren": 380,
  "vertaald": 338,
  "steekproef": {
    "gekozen": 20,
    "klopt": 20,
    "percentage": 100
  }
} as const;

/** Juridisch staat hier niet: Deze tekst is in het Nederlands en Engels geldig. / This text is valid in Dutch and English. */
export const dict: DiepDeelsLijst<WerkgeverKleinDict> = {
 "hulp": {
  "knop": "Ajuda",
  "titel": "Centro de ajuda",
  "onder": "Tudo para trabalhar bem com a ZekerFlex",
  "zoek": "O que procuras?",
  "sluit": "Fechar",
  "terug": "Voltar",
  "tabs": {
   "home": "Início",
   "hulp": "Ajuda",
   "nieuws": "Novidades"
  },
  "home": {
   "vragen": [
    "Perguntas frequentes",
    "Resposta rápida ao que as empresas mais perguntam"
   ],
   "handleidingen": [
    "Guias",
    "Explicado passo a passo na nossa base de conhecimento"
   ],
   "chat": [
    "Fala connosco no chat",
    "Contacto direto com a nossa equipa"
   ],
   "mail": [
    "Envia-nos um e-mail",
    "Algo não funciona? Nós ajudamos."
   ],
   "feedback": [
    "Dá-nos a tua opinião",
    "O que pode melhorar? Lemos tudo."
   ],
   "community": [
    "Comunidade ZekerFlex",
    "Novidades, perguntas e ideias no nosso grupo"
   ],
   "status": {
    "titel": "Estado",
    "ok": "Tudo funciona como deve",
    "traag": "Uma parte está mais lenta do que o normal",
    "storing": "Há uma avaria; estamos a tratar dela",
    "onbekend": "Vê se está tudo a funcionar"
   }
  },
  "hulp": {
   "titel": "Perguntas frequentes",
   "leeg": "Nenhuma resposta encontrada para “{q}”.",
   "vraagHet": "Faz a tua pergunta no chat",
   "alles": "Todas as perguntas frequentes no site"
  },
  "feedback": {
   "titel": "Dá-nos a tua opinião",
   "uitleg": "O que achas da ZekerFlex para empresas? O que falta ou o que não é prático? A tua mensagem chega à nossa equipa.",
   "veld": "A tua opinião",
   "plaatshouder": "P. ex. gostava de ter um resumo de…",
   "stuur": "Enviar",
   "bezig": "A enviar…",
   "klaar": "Obrigado! A nossa equipa lê a tua mensagem.",
   "fout": "Não foi possível enviar. Tenta de novo daqui a pouco.",
   "teKort": "Escreve um pouco mais, para te compreendermos melhor."
  },
  "nieuws": {
   "titel": "Novidades na app",
   "nieuw": "Novo"
  },
  "rondleiding": [
   "Visita guiada à app",
   "Onde encontrar tudo e como funciona, em poucos passos."
  ],
  "kennis": {
   "titel": "Da nossa base de conhecimento",
   "alles": "Centro de ajuda para empregadores no site (em neerlandês)"
  },
  "vragen": [
   {
    "v": "Como publico um trabalho?",
    "a": "Em O teu início, escolhe o botão Publicar trabalho. Indica o que há a fazer, quando e onde, e que tarifa ofereces. Depois, os trabalhadores adequados veem o trabalho e podem candidatar-se.",
    "link": {
     "label": "Publicar trabalho"
    }
   },
   {
    "v": "Porque é que a ZekerFlex pede os dados da minha empresa?",
    "a": "Podes publicar um trabalho e ver as candidaturas de imediato, sem verificação; em O teu início vês até onde já chegaste. Quando escolhes um freelancer, pedimos mais alguns dados: o teu número de KVK (fora dos Países Baixos, o número de IVA ou de registo), o nome da tua empresa, uma pessoa de contacto e quem assina o contrato. Assim os trabalhadores sabem que és uma empresa real. A tua escolha fica guardada e recebes uma notificação assim que puderes agendar.",
    "link": {
     "label": "Ir para O teu início"
    }
   },
   {
    "v": "Como escolho quem agendo?",
    "a": "Abre o trabalho em Trabalhos. Aí vês quem se candidatou. Escolhe o trabalhador que queres agendar. Antes podes enviar-lhe uma mensagem no Chat.",
    "link": {
     "label": "Ir para Trabalhos"
    }
   },
   {
    "v": "Posso voltar a pedir trabalhadores com quem fiquei satisfeito?",
    "a": "Guarda-os em Favoritos. Além disso, os trabalhadores que te seguem recebem uma notificação assim que publicas um trabalho novo.",
    "link": {
     "label": "Ir para Favoritos"
    }
   },
   {
    "v": "Como aprovo horas?",
    "a": "No fim de um trabalho, o trabalhador envia as horas. Em Aprovar horas vês o que está pendente. Só as horas aprovadas são faturadas. Não queres clicar sempre? Ativa lá a aprovação automática.",
    "link": {
     "label": "Ir para Aprovar horas"
    }
   },
   {
    "v": "Onde encontro as minhas faturas e como as pago?",
    "a": "Em Faturas estão todas as tuas faturas. Na fatura e na página de pagamento vês como pagar, incluindo por transferência bancária. Se transferires o dinheiro, a ZekerFlex marca a fatura como paga assim que o valor for creditado.",
    "link": {
     "label": "Ir para Faturas"
    }
   },
   {
    "v": "Como obtenho rapidamente uma visão dos meus custos de pessoal e das minhas salas?",
    "a": "Abre Empresa num relance. Escolhe o tipo de empresa, carrega o conjunto de exemplo e preenche os teus números: pessoal com fte e custos, as tuas salas (por exemplo, o número de consultórios) e quão cheias estão em cada parte do dia. Vês então a percentagem de custos de pessoal, quantas salas precisas mesmo no momento de maior movimento, quando há muito ou pouco movimento e o que isso significa para a tua disposição e a tua equipa.",
    "link": {
     "label": "Ir para Empresa num relance"
    }
   },
   {
    "v": "Como contacto um trabalhador?",
    "a": "Através do Chat. Além de texto, envias fotografias e documentos, partilhas uma localização (também em direto), agendas uma mensagem para mais tarde e crias um compromisso no qual as pessoas se podem inscrever.",
    "link": {
     "label": "Ir para o Chat"
    }
   },
   {
    "v": "Um colega também pode iniciar sessão?",
    "a": "Sim. Convida os teus colegas na página Equipa. Iniciam sessão com a própria conta.",
    "link": {
     "label": "Ir para Equipa"
    }
   },
   {
    "v": "Como bloqueio um trabalhador?",
    "a": "Em Bloqueados geres os trabalhadores que já não queres ver nos teus trabalhos. Um trabalhador bloqueado também não pode iniciar uma nova conversa contigo.",
    "link": {
     "label": "Ir para Bloqueados"
    }
   },
   {
    "v": "Onde encontro os modelos de contrato?",
    "a": "Em Modelos de contrato estão os contratos que podes usar, e em Conformidade vês o que tens de tratar para os trabalhadores na tua situação.",
    "link": {
     "label": "Ir para Modelos de contrato"
    }
   },
   {
    "v": "Como recebo notificações?",
    "a": "O sino no topo mostra o que há de novo, por exemplo uma candidatura a um trabalho ou horas pendentes. Ativa as notificações no telemóvel em Definições e recebe-as mesmo com a ZekerFlex fechada.",
    "link": {
     "label": "Ir para Definições"
    }
   },
   {
    "v": "Algo corre mal com um trabalhador ou um trabalho. Quem me ajuda?",
    "a": "Envia-nos uma mensagem através de Fala connosco no chat; ajudamos-te o mais depressa possível. É sobre o próprio trabalho, como horários ou morada? Então envia uma mensagem ao trabalhador no Chat.",
    "link": {
     "label": "Fala connosco no chat"
    }
   }
  ],
  "nieuwsItems": [
   {
    "datum": "15 de novembro de 2026",
    "titel": "Novo: Empresa num relance",
    "tekst": "Introduz o teu pessoal, os custos e as salas em poucos minutos. Vês a percentagem de custos de pessoal, quantas salas precisas mesmo no momento de maior movimento, quando estão ocupadas e onde podes melhorar.",
    "link": {
     "label": "Ir para Empresa num relance"
    }
   },
   {
    "datum": "15 de novembro de 2026",
    "titel": "Mais possibilidades no chat",
    "tekst": "Envia stickers, partilha a tua localização em direto (15 minutos, 1 hora ou 8 horas), agenda uma mensagem para mais tarde, publica um estado de 24 horas, partilha um contacto como cartão e cria um compromisso no qual as pessoas se podem inscrever. Está tudo no Chat.",
    "link": {
     "label": "Ir para o Chat"
    }
   },
   {
    "datum": "14 de novembro de 2026",
    "titel": "Pagar por transferência bancária",
    "tekst": "A fatura e a página de pagamento passam a mostrar também como pagar por transferência bancária. Quando o valor é creditado, a ZekerFlex marca a fatura como paga.",
    "link": {
     "label": "Ir para Faturas"
    }
   },
   {
    "datum": "14 de novembro de 2026",
    "titel": "O teu trabalho fica guardado ao registares-te",
    "tekst": "Se começares um trabalho antes de teres conta, fica à tua espera depois do registo. Não precisas de o preencher de novo."
   },
   {
    "datum": "10 de novembro de 2026",
    "titel": "O nome da tua empresa aparece em cada trabalho",
    "tekst": "Os trabalhadores veem em cada trabalho e nas notificações para que empresa trabalham, mesmo que o trabalho seja numa morada à parte."
   }
  ]
 },
 "inkaart": {
  "dagen": [
   "segunda-feira",
   "terça-feira",
   "quarta-feira",
   "quinta-feira",
   "sexta-feira",
   "sábado",
   "domingo"
  ],
  "dagdelen": [
   {
    "naam": "manhã",
    "tijd": "das 6 às 12 h"
   },
   {
    "naam": "tarde",
    "tijd": "das 12 às 18 h"
   },
   {
    "naam": "noite",
    "tijd": "das 18 às 24 h"
   }
  ],
  "overig": "Outros",
  "pagina": {
   "titel": "Empresa num relance",
   "eyebrow": "Análise",
   "subtitel": "Introduz o teu pessoal, os custos e as salas em poucos minutos. Vês quanto custa o teu pessoal, quantas salas precisas mesmo, quando há mais movimento e o que podes melhorar."
  },
  "tabs": {
   "label": "Secções de Empresa num relance",
   "resultaat": "Resultado",
   "gegevens": "Dados",
   "personeel": "Pessoal",
   "ruimtes": "Salas",
   "bezetting": "Ocupação"
  },
  "voortgang": {
   "titel": "Quão completa está a tua imagem?",
   "aria": "Grau de preenchimento dos dados introduzidos",
   "hint": "Basta uma estimativa. Quanto mais preencheres, mais preciso será o que podemos dizer."
  },
  "balk": {
   "bewaar": "Guardar",
   "bezig": "A guardar…",
   "gewijzigd": "Tens alterações por guardar.",
   "klaar": "Está tudo guardado.",
   "bewaard": "Guardado.",
   "fout": "Não foi possível guardar. Tenta de novo daqui a pouco.",
   "alleenLezen": "Podes ver estes dados. Um administrador ou gestor local pode alterá-los."
  },
  "start": {
   "titel": "Começa pelo teu tipo de empresa",
   "tekst": "Em Dados, escolhe que empresa tens e carrega um conjunto de exemplo: as salas e os grupos de pessoal correspondentes ficam logo preenchidos. Tu introduzes as quantidades e os números; nós calculamos o que daí resulta.",
   "knop": "Ir para Dados"
  },
  "kpi": {
   "personeelPct": "Custos de pessoal, % da faturação",
   "kostenPerFte": "Custo por fte",
   "ruimtes": "Salas",
   "gemBezetting": "Ocupação média",
   "omzetPerFte": "Faturação por fte",
   "huurPct": "Renda, % da faturação",
   "omzetPerM2": "Faturação por m²",
   "m2PerFte": "m² por fte",
   "perJaar": "{bedrag} por ano",
   "doel": "objetivo {pct}%",
   "fte": "{n} fte",
   "m2Samen": "{n} m² no total",
   "vulPersoneelOmzet": "Preenche o pessoal e a faturação",
   "vulFte": "Preenche os fte em Pessoal",
   "vulOppervlakte": "Preenche a área para os m²",
   "vulDrukte": "Preenche o movimento em Ocupação",
   "overOpen": "nas partes do dia abertas, {n} tipo(s) de sala preenchido(s)",
   "kerncijfers": "Números principais",
   "meer": "Mais números"
  },
  "signalen": {
   "kop": "O que se destaca",
   "leeg": "Ainda nada de especial. Preenche mais e vemos contigo.",
   "aandacht": "Atenção",
   "info": "Info",
   "sjablonen": {
    "geen-ruimtes": {
     "titel": "Adiciona as tuas salas",
     "waarom": "Sem salas não podemos dizer nada sobre a ocupação ou a disposição. Em Salas, escolhe um conjunto de exemplo para o teu tipo de empresa ou adiciona-as tu."
    },
    "geen-bezetting": {
     "titel": "Indica quando as tuas salas estão ocupadas",
     "waarom": "Tens salas, mas ainda não indicaste quão cheias estão. Em Ocupação, coloca uma percentagem por parte do dia para cada sala (basta uma estimativa) e verás onde sobra capacidade."
    },
    "personeel-boven-doel": {
     "titel": "Os custos de pessoal estão {teveel} pontos percentuais acima do teu objetivo",
     "waarom": "Os teus custos de pessoal são {pct}% da tua faturação; o teu objetivo é {doel}%. Analisa os momentos em que há mais pessoas do que o necessário (vê a escala abaixo) e usa trabalhadores flexíveis só nos momentos de maior movimento.",
     "waaromAnders": "Os teus custos de pessoal são {pct}% da tua faturação; o teu objetivo é {doel}%. São cerca de {bedrag} por ano. Analisa os momentos em que há mais pessoas do que o necessário (vê a escala abaixo) e usa trabalhadores flexíveis só nos momentos de maior movimento.",
     "actie": "Publicar trabalho para um momento de maior movimento"
    },
    "personeel-binnen-doel": {
     "titel": "Custos de pessoal dentro do teu objetivo",
     "waarom": "{pct}% da tua faturação; o teu objetivo é {doel}%."
    },
    "personeel-doel": {
     "titel": "Os custos de pessoal são {pct}% da tua faturação",
     "waarom": "Em Dados, define um objetivo para esta percentagem e mostramos se estás acima ou abaixo. Não comparamos com outras empresas: o resultado depende demasiado do teu tipo de trabalho."
    },
    "personeel-omzet": {
     "titel": "Preenche a faturação para calcular a percentagem de custos de pessoal",
     "waarom": "Temos o pessoal, mas ainda não a faturação (ou o orçamento) anual. Sem isso não podemos calcular a percentagem."
    },
    "rustig": {
     "titel": "{naam} tem uma ocupação média de {gemiddeld}%",
     "waarom": "Está abaixo do limite de {grens}% que usamos enquanto não definires um objetivo. Podes partilhar a utilização com outro departamento, planear outras atividades na sala ou dar-lhe outro destino.",
     "waaromAnders": "Está abaixo do teu objetivo de {grens}%. Podes partilhar a utilização com outro departamento, planear outras atividades na sala ou dar-lhe outro destino.",
     "erbij": "No total, estas salas estão vazias cerca de {uren} horas por semana dentro do teu horário de funcionamento."
    },
    "minder-nodig": {
     "titel": "{naam}: no teu momento de maior movimento precisas de {nodig} das {aantal}",
     "waarom": "O momento de maior movimento é {plek} ({pct}% de ocupação). Nessa altura ficam {leeg} vazias. Isso não significa que tenham de desaparecer: vê se consegues distribuir os picos e usar o espaço de outra forma."
    },
    "vol": {
     "titel": "{naam} está a {pct}% ({plek})",
     "waarom": "Neste momento quase não há margem para atrasos ou um compromisso extra. Vê se consegues distribuí-lo por partes do dia mais calmas."
    },
    "spreiding": {
     "titel": "O movimento está mal distribuído ao longo da semana",
     "waarom": "A parte do dia com mais movimento é {piekPlek} ({piekPct}%) e a mais calma {dalPlek} ({dalPct}%): uma diferença de {verschil} pontos percentuais. Se precisas de mais pessoas no pico e menos na quebra, podes usar trabalhadores flexíveis no pico em vez de pessoal fixo.",
     "actie": "Publicar trabalho para o pico"
    },
    "m2-per-fte": {
     "titel": "{m2fte} m² de espaço por fte",
     "waarom": "Tens {m2} m² de salas e {fte} fte. Compara este número com um ano anterior ou com outro local teu; não damos uma norma geral."
    }
   }
  },
  "rooster": {
   "kop": "Quando há mais movimento",
   "uitleg": "Ocupação média de todas as tuas salas por parte do dia. Quanto mais escuro, mais movimento; um traço significa fechado ou por preencher.",
   "piekDal": "O momento de maior movimento é {piek} ({piekPct}%) e o mais calmo {dal} ({dalPct}%).",
   "gesloten": "fechado ou por preencher",
   "bezet": "{pct}% ocupado",
   "caption": "Ocupação média por dia e parte do dia"
  },
  "perRuimte": {
   "kop": "Por sala",
   "caption": "Ocupação e capacidade por sala",
   "ruimte": "Sala",
   "aantal": "Quantidade",
   "gemBezet": "Ocup. média",
   "nodig": "Necessárias no pico",
   "leeg": "Vazias no pico",
   "uren": "Horas vazias por semana",
   "noot": "Tudo o que está acima vem do que tu próprio introduziste; não comparamos com outras empresas."
  },
  "gegevens": {
   "bedrijfKop": "Que tipo de empresa é?",
   "soort": "Tipo de empresa",
   "soortUitleg": "Com isto preenchemos já os nomes das salas e os grupos de pessoal. As quantidades e os números preenches tu.",
   "jaar": "De que ano são os números?",
   "voorbeeld": "Carregar conjunto de exemplo para {soort}",
   "vervangVraag": "Isto substitui as tuas salas e grupos de pessoal atuais pelos nomes do conjunto de exemplo. As quantidades e a ocupação que preencheste perdem-se. Continuar?",
   "ja": "Sim, substituir",
   "nee": "Não, deixar como está",
   "geldKop": "Dinheiro",
   "geldUitleg": "Por ano, em euros inteiros. Basta uma estimativa.",
   "omzet": "Faturação ou orçamento",
   "personeelskosten": "Custos totais de pessoal",
   "personeelskostenUitleg": "Só se não os preencheres por grupo em Pessoal. Inclui os encargos da entidade empregadora.",
   "huur": "Renda dos espaços",
   "perJaarEenheid": "€ por ano",
   "doelenKop": "Os teus próprios objetivos",
   "doelenUitleg": "Aonde queres chegar? Comparamos com o teu próprio objetivo, não com outras empresas. Podes deixar em branco.",
   "doelPersoneel": "Objetivo para os custos de pessoal",
   "doelPersoneelEenheid": "% da faturação",
   "doelBezetting": "Objetivo para a ocupação das salas",
   "doelBezettingEenheid": "% de ocupação",
   "doelBezettingUitleg": "As salas que, em média, fiquem abaixo recebem um alerta. Sem objetivo usamos 40%.",
   "openKop": "Quando estás aberto?",
   "openUitleg": "Assinala as partes do dia em que as tuas salas são usadas. Só essas contam para a ocupação.",
   "openCaption": "Partes do dia abertas por dia",
   "openLabel": "{dag} {deel}: aberto"
  },
  "personeel": {
   "uitleg": "Grupos de pessoal com os seus fte (equivalentes a tempo inteiro) e o que custam por ano, com encargos da entidade empregadora incluídos. Só sabes o total? Preenche-o em Dados.",
   "groep": "Grupo",
   "fte": "Número de fte",
   "kosten": "Custos",
   "verwijder": "Remover o grupo {naam}",
   "leeg": "Ainda não há grupos. Adiciona um ou carrega um conjunto de exemplo em Dados.",
   "voeg": "+ Adicionar grupo"
  },
  "ruimtes": {
   "uitleg": "Uma linha por tipo de sala. Tens 12 consultórios iguais? Então uma linha com quantidade 12. A área é a de uma sala. O departamento e o piso ajudam a ver como tudo está distribuído.",
   "naam": "Nome",
   "soort": "Tipo",
   "soortUitleg": "Por exemplo, consultório ou sala de aula",
   "aantal": "Quantidade",
   "m2": "Área por sala",
   "plekken": "Lugares por sala",
   "plekkenUitleg": "Cadeiras, camas ou postos de trabalho",
   "afdeling": "Departamento",
   "verdieping": "Piso",
   "notitie": "Nota",
   "notitieUitleg": "Por exemplo: ao lado da sala de espera",
   "verwijder": "Remover a sala {naam}",
   "leeg": "Ainda não há salas. Adiciona uma ou carrega em Dados um conjunto de exemplo para o teu tipo de empresa.",
   "voeg": "+ Adicionar sala",
   "nieuwNaam": "Nova sala",
   "nieuweGroep": "Novo grupo"
  },
  "bezetting": {
   "uitleg": "Que percentagem das salas (deste tipo) está ocupada, em média, em cada parte do dia? Basta uma estimativa. Não preenchas as partes do dia em que não estás aberto; se não estiver certo, abre-as em Dados.",
   "eerst": "Primeiro adiciona salas em Salas.",
   "ruimte": "Sala",
   "vul": "Preencher todas as partes do dia abertas com (%)",
   "vulKnop": "Preencher",
   "kopieer": "Copiar para todas as salas",
   "geenOpen": "Não há nenhuma parte do dia aberta. Indica em Dados quando estás aberto.",
   "caption": "Ocupação de {naam} por dia e parte do dia, em percentagem",
   "cel": "{naam}, {dag} {deel}, percentagem ocupada{gesloten}",
   "gesloten": "(fechado)"
  }
 },
 "rondleiding": {
  "stap": "Passo {n} de {m}",
  "volgende": "Seguinte",
  "vorige": "Anterior",
  "overslaan": "Ignorar",
  "klaar": "Concluído",
  "opnieuw": [
   "Visita guiada à app",
   "Onde encontrar tudo e como funciona, em poucos passos."
  ],
  "stappen": {
   "welkom": [
    "Bem-vindo à ZekerFlex",
    "Em poucos passos mostramos onde encontras tudo como empresa: publicar trabalhos, escolher pessoas, aprovar horas e pagar. Podes ignorar a qualquer momento."
   ],
   "klus": [
    "Publicar um trabalho",
    "Escolhe Publicar trabalho, indica o que há a fazer, quando e onde, e que tarifa ofereces. Depois os trabalhadores adequados veem-no. Todos os teus trabalhos estão em Trabalhos."
   ],
   "inplannen": [
    "Agendar alguém",
    "Abre um trabalho em Trabalhos: aí vês quem se candidatou. Escolhe o trabalhador que queres agendar. Antes podes enviar-lhe uma mensagem no Chat. Se escolheres alguém e a tua empresa ainda não tiver sido verificada, pedimos primeiro alguns dados da empresa; a tua escolha fica guardada."
   ],
   "uren": [
    "Aprovar horas",
    "No fim, o trabalhador envia as horas. Em Aprovar horas aprovas ou corriges. Só as horas aprovadas são faturadas; lá podes ativar a aprovação automática."
   ],
   "facturen": [
    "Faturas e pagamentos",
    "Em Faturas estão todas as tuas faturas. Podes pagar online ou por transferência bancária; a fatura e a página de pagamento explicam como."
   ],
   "chat": [
    "Chat com os trabalhadores",
    "No Chat envias mensagens, fotografias e documentos, partilhas uma localização, agendas uma mensagem para mais tarde ou crias um compromisso no qual as pessoas se podem inscrever."
   ],
   "hulp": [
    "Ajuda e guias",
    "No ponto de interrogação encontras perguntas frequentes, novidades, guias e o chat com a nossa equipa. O Centro de ajuda também está no menu. É lá que podes repetir a visita sempre que quiseres."
   ]
  }
 },
 "kaart": {
  "title": "O teu primeiro trabalho",
  "sub": "Faltam {nog} de {totaal} passos, cerca de {min} min.",
  "stepOf": "Passo {n} de {totaal}",
  "minutes": "± {min} min",
  "minutesNul": "nós avisamos-te",
  "optional": "dica",
  "start": "Continuar"
 },
 "stappen": {
  "org": {
   "title": "Diz-nos que tipo de empresa és",
   "why": "Assim, em cada novo trabalho mostramos-te os candidatos adequados."
  },
  "adres": {
   "title": "Confirma a morada do teu local de trabalho",
   "why": "Os freelancers veem onde vão trabalhar e calculamos o tempo de deslocação até à tua morada."
  },
  "profiel": {
   "title": "Vê o perfil da tua empresa",
   "why": "Nome da empresa, contactos e logótipo: assim os freelancers veem logo quem és."
  },
  "email": {
   "title": "Confirma o teu endereço de e-mail",
   "why": "Assim sabemos que é o teu endereço. Sem confirmação não enviamos avisos sobre candidaturas e horas."
  },
  "klus": {
   "title": "Publica o teu primeiro trabalho",
   "why": "Publicar um trabalho demora poucos minutos. Fica logo visível e os freelancers da tua região podem candidatar-se."
  },
  "reacties": {
   "title": "Vê as candidaturas ao teu trabalho",
   "why": "Assim que um freelancer se candidatar, recebes uma notificação. Vês quem é, quantas vezes compareceu e o que pede."
  },
  "kiezen": {
   "title": "Escolhe um freelancer",
   "why": "Escolhe quem queres agendar. Nessa altura pedimos alguns dados da empresa e a tua escolha fica guardada."
  },
  "afronden": {
   "title": "Conclui o teu início",
   "why": "Assim que agendares alguém, o teu início está concluído."
  }
 },
 "samen": {
  "groep": {
   "planning": "Planeamento",
   "uren": "Horas",
   "werkers": "Os meus trabalhadores",
   "regels": "Regras e contratos",
   "cijfers": "Números",
   "chat": "Chat"
  },
  "tab": {
   "kalender": "Calendário",
   "week": "Escala semanal",
   "planner": "Planeador de escalas",
   "agenda": "Agenda",
   "uren": "Aprovar",
   "inchecken": "Check-in com código QR",
   "favorieten": "Favoritos",
   "bewaard": "Guardados",
   "geblokkeerd": "Bloqueados",
   "compliance": "Conformidade",
   "rapportages": "Relatórios",
   "inkaart": "Empresa num relance",
   "berichten": "Mensagens",
   "assistent": "Assistente"
  }
 },
 "melding": {
  "tegenbodTitel": "Nova contraproposta",
  "tegenbodBody": "{naam} propõe € {tarief}/h para {dienst}.",
  "reactieTitel": "Nova candidatura",
  "reactieBody": "{naam} quer fazer {dienst}. Escolhe antes de o trabalho começar.",
  "urenEen": "{n} folha de horas por aprovar",
  "urenMeer": "{n} folhas de horas por aprovar",
  "urenBody": "Aprova para que o pagamento dos teus trabalhadores possa avançar.",
  "nietVolTitel": "Turno ainda não preenchido",
  "nietVolBody": "{dienst}: {vrij} vaga(s) em aberto, começa dentro de {uren} horas."
 },
 "aanbreng": {
  "tipVan": "Estás a registar-te através de uma recomendação de {naam}, um trabalhador na ZekerFlex.",
  "tipVanWerker": "Estás a registar-te através de uma recomendação de um trabalhador na ZekerFlex."
 }
};
