// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 8e46c91358450affd2210b5139fda58c12d2f2a04bd4bf2d7f236145c4bdbf67
import type { WerkgeverKleinDict } from "@/lib/i18n/werkgeverklein";
import type { DiepDeelsLijst } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "es",
  "gemaakt": "2026-12-26T00:21:32.768Z",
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
  "knop": "Ayuda",
  "titel": "Centro de ayuda",
  "onder": "Todo para trabajar bien con ZekerFlex",
  "zoek": "¿Qué estás buscando?",
  "sluit": "Cerrar",
  "terug": "Atrás",
  "tabs": {
   "home": "Inicio",
   "hulp": "Ayuda",
   "nieuws": "Novedades"
  },
  "home": {
   "vragen": [
    "Preguntas frecuentes",
    "Respuesta rápida a lo que más preguntan las empresas"
   ],
   "handleidingen": [
    "Guías",
    "Explicado paso a paso en nuestra base de conocimientos"
   ],
   "chat": [
    "Chatea con nosotros",
    "Contacto directo con nuestro equipo"
   ],
   "mail": [
    "Escríbenos",
    "¿Algo no funciona? Te ayudamos."
   ],
   "feedback": [
    "Danos tu opinión",
    "¿Qué podemos mejorar? Lo leemos todo."
   ],
   "community": [
    "Comunidad ZekerFlex",
    "Novedades, preguntas e ideas en nuestro grupo"
   ],
   "status": {
    "titel": "Estado",
    "ok": "Todo funciona como debe",
    "traag": "Una parte va más lenta de lo normal",
    "storing": "Hay una avería; estamos trabajando en ello",
    "onbekend": "Comprueba si todo funciona"
   }
  },
  "hulp": {
   "titel": "Preguntas frecuentes",
   "leeg": "No se ha encontrado respuesta para “{q}”.",
   "vraagHet": "Haz tu pregunta en el chat",
   "alles": "Todas las preguntas frecuentes en la web"
  },
  "feedback": {
   "titel": "Danos tu opinión",
   "uitleg": "¿Qué te parece ZekerFlex para empresas? ¿Qué falta o qué no resulta práctico? Tu mensaje llega a nuestro equipo.",
   "veld": "Tu opinión",
   "plaatshouder": "P. ej. me gustaría tener un resumen de…",
   "stuur": "Enviar",
   "bezig": "Enviando…",
   "klaar": "¡Gracias! Nuestro equipo lee tu mensaje.",
   "fout": "No se ha podido enviar. Inténtalo de nuevo en un momento.",
   "teKort": "Escribe un poco más para que te entendamos mejor."
  },
  "nieuws": {
   "titel": "Novedades en la app",
   "nieuw": "Nuevo"
  },
  "rondleiding": [
   "Recorrido por la app",
   "Dónde encontrarlo todo y cómo funciona, en pocos pasos."
  ],
  "kennis": {
   "titel": "De nuestra base de conocimientos",
   "alles": "Centro de ayuda para empleadores en la web (en neerlandés)"
  },
  "vragen": [
   {
    "v": "¿Cómo publico un trabajo?",
    "a": "En Tu inicio, pulsa el botón Publicar un trabajo. Indica qué hay que hacer, cuándo y dónde, y qué tarifa ofreces. Después, los trabajadores que encajan con el trabajo lo ven y pueden postularse.",
    "link": {
     "label": "Publicar un trabajo"
    }
   },
   {
    "v": "¿Por qué ZekerFlex pide los datos de mi empresa?",
    "a": "Puedes publicar un trabajo y ver las candidaturas enseguida, sin ninguna comprobación; en Tu inicio ves cuánto te falta. Cuando eliges a un autónomo, te pedimos algunos datos más: tu número KVK (fuera de los Países Bajos, tu número de IVA o de registro), el nombre de tu empresa, una persona de contacto y quién firma el contrato. Así los trabajadores saben que eres una empresa real. Tu elección se guarda y recibes un aviso en cuanto puedas programar.",
    "link": {
     "label": "Ir a Tu inicio"
    }
   },
   {
    "v": "¿Cómo elijo a quién programo?",
    "a": "Abre el trabajo en Trabajos. Allí ves quién se ha postulado. Elige al trabajador que quieres programar. Antes puedes enviarle un mensaje en el Chat.",
    "link": {
     "label": "Ir a Trabajos"
    }
   },
   {
    "v": "¿Puedo volver a pedir a trabajadores con los que estoy contento?",
    "a": "Guárdalos en Favoritos. Además, los trabajadores que te siguen reciben un aviso en cuanto publicas un trabajo nuevo.",
    "link": {
     "label": "Ir a Favoritos"
    }
   },
   {
    "v": "¿Cómo apruebo las horas?",
    "a": "Al terminar un trabajo, el trabajador envía sus horas. En Aprobar horas ves lo que está pendiente. Solo se facturan las horas aprobadas. ¿No quieres pulsar cada vez? Activa allí la aprobación automática.",
    "link": {
     "label": "Ir a Aprobar horas"
    }
   },
   {
    "v": "¿Dónde encuentro mis facturas y cómo las pago?",
    "a": "En Facturas están todas tus facturas. En la factura y en la página de pago se indica cómo pagar, también por transferencia bancaria. Si haces una transferencia, ZekerFlex marca la factura como pagada en cuanto se abona el importe.",
    "link": {
     "label": "Ir a Facturas"
    }
   },
   {
    "v": "¿Cómo obtengo rápido una visión de mis costes de personal y de mis salas?",
    "a": "Abre Resumen de la empresa. Elige tu tipo de empresa, carga el conjunto de ejemplo e introduce tus cifras: personal con fte y costes, tus salas (por ejemplo, el número de consultas) y lo llenas que están en cada franja del día. Verás el porcentaje de costes de personal, cuántas salas necesitas de verdad en el momento de más actividad, cuándo hay mucho o poco movimiento y qué significa eso para tu distribución y tu plantilla.",
    "link": {
     "label": "Ir a Resumen de la empresa"
    }
   },
   {
    "v": "¿Cómo contacto con un trabajador?",
    "a": "Por el Chat. Además de texto, envías fotos y documentos, compartes una ubicación (también en directo), programas un mensaje para más tarde y creas una cita a la que la gente puede apuntarse.",
    "link": {
     "label": "Ir al Chat"
    }
   },
   {
    "v": "¿Puede iniciar sesión también un compañero?",
    "a": "Sí. Invita a tus compañeros en la página Equipo. Inician sesión con su propia cuenta.",
    "link": {
     "label": "Ir a Equipo"
    }
   },
   {
    "v": "¿Cómo bloqueo a un trabajador?",
    "a": "En Bloqueados gestionas a los trabajadores que ya no quieres ver en tus trabajos. Un trabajador bloqueado tampoco puede iniciar una conversación nueva contigo.",
    "link": {
     "label": "Ir a Bloqueados"
    }
   },
   {
    "v": "¿Dónde encuentro los contratos modelo?",
    "a": "En Contratos modelo están los contratos que puedes usar, y en Cumplimiento ves lo que tienes que tramitar para los trabajadores en tu situación.",
    "link": {
     "label": "Ir a Contratos modelo"
    }
   },
   {
    "v": "¿Cómo recibo notificaciones?",
    "a": "La campana de arriba muestra las novedades, por ejemplo una candidatura a un trabajo u horas pendientes. Activa las notificaciones en tu móvil en Ajustes y las recibirás también con ZekerFlex cerrado.",
    "link": {
     "label": "Ir a Ajustes"
    }
   },
   {
    "v": "Algo va mal con un trabajador o un trabajo. ¿Quién me ayuda?",
    "a": "Envíanos un mensaje desde Chatea con nosotros; te ayudamos lo antes posible. ¿Se trata del propio trabajo, como los horarios o la dirección? Entonces envía un mensaje al trabajador en el Chat.",
    "link": {
     "label": "Chatea con nosotros"
    }
   }
  ],
  "nieuwsItems": [
   {
    "datum": "15 de noviembre de 2026",
    "titel": "Nuevo: Resumen de la empresa",
    "tekst": "Introduce tu personal, tus costes y tus salas en pocos minutos. Ves el porcentaje de costes de personal, cuántas salas necesitas de verdad en el momento de más actividad, cuándo están ocupadas y dónde puedes mejorar.",
    "link": {
     "label": "Ir a Resumen de la empresa"
    }
   },
   {
    "datum": "15 de noviembre de 2026",
    "titel": "Más posibilidades en el chat",
    "tekst": "Envía stickers, comparte tu ubicación en directo (15 minutos, 1 hora u 8 horas), programa un mensaje para más tarde, publica un estado de 24 horas, comparte un contacto como tarjeta y crea una cita a la que la gente puede apuntarse. Lo tienes todo en el Chat.",
    "link": {
     "label": "Ir al Chat"
    }
   },
   {
    "datum": "14 de noviembre de 2026",
    "titel": "Pagar por transferencia bancaria",
    "tekst": "En la factura y en la página de pago ahora también se explica cómo pagar por transferencia bancaria. Cuando se abona el importe, ZekerFlex marca la factura como pagada.",
    "link": {
     "label": "Ir a Facturas"
    }
   },
   {
    "datum": "14 de noviembre de 2026",
    "titel": "Tu trabajo se conserva al registrarte",
    "tekst": "Si empiezas un trabajo antes de tener cuenta, lo tendrás listo después de registrarte. No tienes que volver a rellenarlo."
   },
   {
    "datum": "10 de noviembre de 2026",
    "titel": "El nombre de tu empresa aparece en cada trabajo",
    "tekst": "Los trabajadores ven en cada trabajo y en sus notificaciones para qué empresa trabajan, incluso si el trabajo es en una dirección aparte."
   }
  ]
 },
 "inkaart": {
  "dagen": [
   "lunes",
   "martes",
   "miércoles",
   "jueves",
   "viernes",
   "sábado",
   "domingo"
  ],
  "dagdelen": [
   {
    "naam": "mañana",
    "tijd": "de 6 a 12 h"
   },
   {
    "naam": "tarde",
    "tijd": "de 12 a 18 h"
   },
   {
    "naam": "noche",
    "tijd": "de 18 a 24 h"
   }
  ],
  "overig": "Otros",
  "pagina": {
   "titel": "Resumen de la empresa",
   "eyebrow": "Análisis",
   "subtitel": "Introduce tu personal, tus costes y tus salas en pocos minutos. Ves lo que cuesta tu personal, cuántas salas necesitas de verdad, cuándo hay más actividad y qué puedes mejorar."
  },
  "tabs": {
   "label": "Secciones de Resumen de la empresa",
   "resultaat": "Resultado",
   "gegevens": "Datos",
   "personeel": "Personal",
   "ruimtes": "Salas",
   "bezetting": "Ocupación"
  },
  "voortgang": {
   "titel": "¿Está completa tu imagen?",
   "aria": "Grado de cumplimentación de los datos introducidos",
   "hint": "Basta con una estimación. Cuanto más rellenes, más preciso será lo que podamos decir."
  },
  "balk": {
   "bewaar": "Guardar",
   "bezig": "Guardando…",
   "gewijzigd": "Tienes cambios sin guardar.",
   "klaar": "Todo está guardado.",
   "bewaard": "Guardado.",
   "fout": "No se ha podido guardar. Inténtalo de nuevo en un momento.",
   "alleenLezen": "Puedes ver estos datos. Un administrador o responsable local puede modificarlos."
  },
  "start": {
   "titel": "Empieza por tu tipo de empresa",
   "tekst": "En Datos, elige qué tipo de empresa tienes y carga un conjunto de ejemplo: así ya aparecen las salas y los grupos de personal correspondientes. Tú introduces las cantidades y las cifras; nosotros calculamos lo que se deduce.",
   "knop": "Ir a Datos"
  },
  "kpi": {
   "personeelPct": "Costes de personal, % de la facturación",
   "kostenPerFte": "Coste por fte",
   "ruimtes": "Salas",
   "gemBezetting": "Ocupación media",
   "omzetPerFte": "Facturación por fte",
   "huurPct": "Alquiler, % de la facturación",
   "omzetPerM2": "Facturación por m²",
   "m2PerFte": "m² por fte",
   "perJaar": "{bedrag} al año",
   "doel": "objetivo {pct}%",
   "fte": "{n} fte",
   "m2Samen": "{n} m² en total",
   "vulPersoneelOmzet": "Introduce el personal y la facturación",
   "vulFte": "Introduce los fte en Personal",
   "vulOppervlakte": "Introduce la superficie para los m²",
   "vulDrukte": "Introduce la actividad en Ocupación",
   "overOpen": "en las franjas abiertas, {n} tipo(s) de sala introducido(s)",
   "kerncijfers": "Cifras clave",
   "meer": "Más cifras"
  },
  "signalen": {
   "kop": "Lo que destaca",
   "leeg": "Nada especial todavía. Rellena más y lo miramos.",
   "aandacht": "Atención",
   "info": "Info",
   "sjablonen": {
    "geen-ruimtes": {
     "titel": "Añade tus salas",
     "waarom": "Sin salas no podemos decir nada sobre ocupación ni distribución. En Salas, elige un conjunto de ejemplo para tu tipo de empresa o añádelas tú."
    },
    "geen-bezetting": {
     "titel": "Indica cuándo están ocupadas tus salas",
     "waarom": "Tienes salas, pero aún no has indicado lo llenas que están. En Ocupación, pon un porcentaje por franja del día para cada sala (basta con una estimación) y verás dónde sobra capacidad."
    },
    "personeel-boven-doel": {
     "titel": "Los costes de personal están {teveel} puntos porcentuales por encima de tu objetivo",
     "waarom": "Tus costes de personal son el {pct}% de tu facturación; tu objetivo es el {doel}%. Revisa los momentos en los que hay más gente de la necesaria (mira el horario de abajo) y usa trabajadores flexibles solo en los momentos de más actividad.",
     "waaromAnders": "Tus costes de personal son el {pct}% de tu facturación; tu objetivo es el {doel}%. Eso supone unos {bedrag} al año. Revisa los momentos en los que hay más gente de la necesaria (mira el horario de abajo) y usa trabajadores flexibles solo en los momentos de más actividad.",
     "actie": "Publicar un trabajo para un momento de mucha actividad"
    },
    "personeel-binnen-doel": {
     "titel": "Costes de personal dentro de tu objetivo",
     "waarom": "{pct}% de tu facturación; tu objetivo es el {doel}%."
    },
    "personeel-doel": {
     "titel": "Los costes de personal son el {pct}% de tu facturación",
     "waarom": "En Datos, fija un objetivo para este porcentaje y te mostraremos si estás por encima o por debajo. No comparamos con otras empresas: el resultado depende demasiado de tu tipo de trabajo."
    },
    "personeel-omzet": {
     "titel": "Introduce tu facturación para calcular el porcentaje de costes de personal",
     "waarom": "Tenemos el personal, pero todavía no la facturación (o presupuesto) anual. Sin ella no podemos calcular el porcentaje."
    },
    "rustig": {
     "titel": "{naam} tiene una ocupación media del {gemiddeld}%",
     "waarom": "Está por debajo del límite del {grens}% que usamos mientras no fijes un objetivo. Puedes compartir su uso con otro departamento, programar otras actividades en ella o darle otro destino.",
     "waaromAnders": "Está por debajo de tu objetivo del {grens}%. Puedes compartir su uso con otro departamento, programar otras actividades en ella o darle otro destino.",
     "erbij": "En total, estas salas están vacías unas {uren} horas por semana dentro de tu horario de apertura."
    },
    "minder-nodig": {
     "titel": "{naam}: en tu momento de más actividad necesitas {nodig} de {aantal}",
     "waarom": "El momento de más actividad es {plek} ({pct}% de ocupación). Entonces quedan {leeg} vacías. Eso no significa que haya que quitarlas: calcula si puedes repartir los picos y si puedes usar el espacio de otra forma."
    },
    "vol": {
     "titel": "{naam} está al {pct}% ({plek})",
     "waarom": "En este momento casi no queda margen para retrasos o una cita extra. Mira si puedes repartirlo entre franjas más tranquilas."
    },
    "spreiding": {
     "titel": "La actividad está mal repartida a lo largo de la semana",
     "waarom": "La franja de más actividad es {piekPlek} ({piekPct}%) y la más tranquila {dalPlek} ({dalPct}%): una diferencia de {verschil} puntos porcentuales. Si necesitas más gente en el pico y menos en el valle, puedes usar trabajadores flexibles en el pico en lugar de personal fijo.",
     "actie": "Publicar un trabajo para el pico"
    },
    "m2-per-fte": {
     "titel": "{m2fte} m² de espacio por fte",
     "waarom": "Tienes {m2} m² en salas y {fte} fte. Compara esta cifra con un año anterior o con otra sede tuya; no damos una norma general."
    }
   }
  },
  "rooster": {
   "kop": "Cuándo hay más actividad",
   "uitleg": "Ocupación media de todas tus salas por franja del día. Cuanto más oscuro, más actividad; un guion significa cerrado o sin rellenar.",
   "piekDal": "El momento de más actividad es {piek} ({piekPct}%) y el más tranquilo {dal} ({dalPct}%).",
   "gesloten": "cerrado o sin rellenar",
   "bezet": "{pct}% ocupado",
   "caption": "Ocupación media por día y franja del día"
  },
  "perRuimte": {
   "kop": "Por sala",
   "caption": "Ocupación y capacidad por sala",
   "ruimte": "Sala",
   "aantal": "Cantidad",
   "gemBezet": "Ocup. media",
   "nodig": "Necesarias en pico",
   "leeg": "Vacías en pico",
   "uren": "Horas vacías por semana",
   "noot": "Todo lo anterior sale de lo que tú mismo has introducido; no comparamos con otras empresas."
  },
  "gegevens": {
   "bedrijfKop": "¿Qué tipo de empresa es?",
   "soort": "Tipo de empresa",
   "soortUitleg": "Con esto rellenamos ya los nombres de las salas y los grupos de personal. Las cantidades y las cifras las introduces tú.",
   "jaar": "¿De qué año son las cifras?",
   "voorbeeld": "Cargar conjunto de ejemplo para {soort}",
   "vervangVraag": "Esto sustituye tus salas y grupos de personal actuales por los nombres del conjunto de ejemplo. Se perderán las cantidades y la ocupación que hayas introducido. ¿Continuar?",
   "ja": "Sí, sustituir",
   "nee": "No, dejarlo como está",
   "geldKop": "Dinero",
   "geldUitleg": "Por año, en euros enteros. Basta con una estimación.",
   "omzet": "Facturación o presupuesto",
   "personeelskosten": "Costes totales de personal",
   "personeelskostenUitleg": "Solo si no los introduces por grupo en Personal. Incluye las cargas sociales de la empresa.",
   "huur": "Alquiler de los espacios",
   "perJaarEenheid": "€ al año",
   "doelenKop": "Tus propios objetivos",
   "doelenUitleg": "¿Adónde quieres llegar? Comparamos con tu propio objetivo, no con otras empresas. Puedes dejarlo vacío.",
   "doelPersoneel": "Objetivo de costes de personal",
   "doelPersoneelEenheid": "% de la facturación",
   "doelBezetting": "Objetivo de ocupación de salas",
   "doelBezettingEenheid": "% de ocupación",
   "doelBezettingUitleg": "Las salas que de media estén por debajo reciben un aviso. Sin objetivo usamos el 40%.",
   "openKop": "¿Cuándo está abierta tu empresa?",
   "openUitleg": "Marca las franjas del día en las que se usan tus salas. Solo esas cuentan para la ocupación.",
   "openCaption": "Franjas abiertas por día",
   "openLabel": "{dag} {deel}: abierto"
  },
  "personeel": {
   "uitleg": "Grupos de personal con sus fte (equivalentes a tiempo completo) y lo que cuestan al año, cargas sociales incluidas. ¿Solo sabes el total? Introdúcelo en Datos.",
   "groep": "Grupo",
   "fte": "Número de fte",
   "kosten": "Costes",
   "verwijder": "Eliminar el grupo {naam}",
   "leeg": "Aún no hay grupos. Añade uno o carga un conjunto de ejemplo en Datos.",
   "voeg": "+ Añadir grupo"
  },
  "ruimtes": {
   "uitleg": "Una línea por tipo de sala. ¿Tienes 12 consultas iguales? Una sola línea con cantidad 12. La superficie es la de una sala. El departamento y la planta ayudan a ver cómo está distribuido todo.",
   "naam": "Nombre",
   "soort": "Tipo",
   "soortUitleg": "Por ejemplo, consulta o aula",
   "aantal": "Cantidad",
   "m2": "Superficie por sala",
   "plekken": "Plazas por sala",
   "plekkenUitleg": "Sillas, camas o puestos de trabajo",
   "afdeling": "Departamento",
   "verdieping": "Planta",
   "notitie": "Nota",
   "notitieUitleg": "Por ejemplo: junto a la sala de espera",
   "verwijder": "Eliminar la sala {naam}",
   "leeg": "Aún no hay salas. Añade una o carga un conjunto de ejemplo para tu tipo de empresa en Datos.",
   "voeg": "+ Añadir sala",
   "nieuwNaam": "Sala nueva",
   "nieuweGroep": "Grupo nuevo"
  },
  "bezetting": {
   "uitleg": "¿Qué porcentaje de las salas (de este tipo) está ocupado de media en cada franja del día? Basta con una estimación. No rellenes las franjas en las que no abres; si no es correcto, márcalas como abiertas en Datos.",
   "eerst": "Primero añade salas en Salas.",
   "ruimte": "Sala",
   "vul": "Rellenar todas las franjas abiertas con (%)",
   "vulKnop": "Rellenar",
   "kopieer": "Copiar a todas las salas",
   "geenOpen": "No hay ninguna franja abierta. Indica en Datos cuándo está abierta tu empresa.",
   "caption": "Ocupación de {naam} por día y franja del día, en porcentaje",
   "cel": "{naam}, {dag} {deel}, porcentaje ocupado{gesloten}",
   "gesloten": "(cerrado)"
  }
 },
 "rondleiding": {
  "stap": "Paso {n} de {m}",
  "volgende": "Siguiente",
  "vorige": "Anterior",
  "overslaan": "Omitir",
  "klaar": "Listo",
  "opnieuw": [
   "Recorrido por la app",
   "Dónde encontrarlo todo y cómo funciona, en pocos pasos."
  ],
  "stappen": {
   "welkom": [
    "Te damos la bienvenida a ZekerFlex",
    "En pocos pasos te enseñamos dónde encontrar todo como empresa: publicar trabajos, elegir personas, aprobar horas y pagar. Puedes omitirlo cuando quieras."
   ],
   "klus": [
    "Publicar un trabajo",
    "Elige Publicar un trabajo, indica qué hay que hacer, cuándo y dónde, y qué tarifa ofreces. Después lo ven los trabajadores adecuados. Todos tus trabajos están en Trabajos."
   ],
   "inplannen": [
    "Programar a alguien",
    "Abre un trabajo en Trabajos: allí ves quién se ha postulado. Elige al trabajador que quieres programar. Antes puedes enviarle un mensaje en el Chat. Si eliges a alguien y tu empresa aún no está comprobada, primero te pedimos algunos datos de la empresa; tu elección se guarda."
   ],
   "uren": [
    "Aprobar horas",
    "Al terminar, el trabajador envía sus horas. En Aprobar horas las apruebas o las corriges. Solo se facturan las horas aprobadas; allí puedes activar la aprobación automática."
   ],
   "facturen": [
    "Facturas y pagos",
    "En Facturas están todas tus facturas. Puedes pagar en línea o por transferencia bancaria; en la factura y en la página de pago se indica cómo."
   ],
   "chat": [
    "Chatea con los trabajadores",
    "En el Chat envías mensajes, fotos y documentos, compartes una ubicación, programas un mensaje para más tarde o creas una cita a la que la gente puede apuntarse."
   ],
   "hulp": [
    "Ayuda y guías",
    "En el signo de interrogación encuentras preguntas frecuentes, novedades, guías y el chat con nuestro equipo. Centro de ayuda también está en el menú. Allí puedes repetir el recorrido cuando quieras."
   ]
  }
 },
 "kaart": {
  "title": "Tu primer trabajo",
  "sub": "Faltan {nog} de {totaal} pasos, unos {min} min.",
  "stepOf": "Paso {n} de {totaal}",
  "minutes": "± {min} min",
  "minutesNul": "te avisaremos",
  "optional": "consejo",
  "start": "Continuar"
 },
 "stappen": {
  "org": {
   "title": "Cuéntanos qué tipo de empresa eres",
   "why": "Así, en cada trabajo nuevo te mostramos los candidatos adecuados."
  },
  "adres": {
   "title": "Confirma la dirección de tu lugar de trabajo",
   "why": "Los autónomos ven dónde van a trabajar y calculamos su tiempo de desplazamiento hasta tu dirección."
  },
  "profiel": {
   "title": "Revisa tu perfil de empresa",
   "why": "Nombre de la empresa, datos de contacto y logotipo: así los autónomos ven enseguida quién eres."
  },
  "email": {
   "title": "Confirma tu correo electrónico",
   "why": "Así sabemos que es tu dirección. Sin confirmación no enviamos avisos sobre candidaturas y horas."
  },
  "klus": {
   "title": "Publica tu primer trabajo",
   "why": "Publicar un trabajo lleva unos minutos. Se activa al instante y los autónomos de tu zona pueden postularse."
  },
  "reacties": {
   "title": "Mira las candidaturas a tu trabajo",
   "why": "En cuanto un autónomo se postule, recibirás un aviso. Ves quién es, cuántas veces se ha presentado y qué pide."
  },
  "kiezen": {
   "title": "Elige a un autónomo",
   "why": "Elige a quién quieres programar. Entonces te pedimos algunos datos de la empresa y tu elección se guarda."
  },
  "afronden": {
   "title": "Termina tu inicio",
   "why": "En cuanto hayas programado a alguien, tu inicio estará completo."
  }
 },
 "samen": {
  "groep": {
   "planning": "Planificación",
   "uren": "Horas",
   "werkers": "Mis trabajadores",
   "regels": "Normas y contratos",
   "cijfers": "Cifras",
   "chat": "Chat"
  },
  "tab": {
   "kalender": "Calendario",
   "week": "Horario semanal",
   "planner": "Planificador de horarios",
   "agenda": "Agenda",
   "uren": "Aprobar",
   "inchecken": "Entrada con código QR",
   "favorieten": "Favoritos",
   "bewaard": "Guardados",
   "geblokkeerd": "Bloqueados",
   "compliance": "Cumplimiento",
   "rapportages": "Informes",
   "inkaart": "Resumen de la empresa",
   "berichten": "Mensajes",
   "assistent": "Asistente"
  }
 },
 "melding": {
  "tegenbodTitel": "Nueva contraoferta",
  "tegenbodBody": "{naam} ofrece € {tarief}/h por {dienst}.",
  "reactieTitel": "Nueva candidatura",
  "reactieBody": "{naam} quiere hacer {dienst}. Elige antes de que empiece el trabajo.",
  "urenEen": "{n} hoja de horas por aprobar",
  "urenMeer": "{n} hojas de horas por aprobar",
  "urenBody": "Apruébalas para que el pago de tus trabajadores pueda ponerse en marcha.",
  "nietVolTitel": "Turno aún sin completar",
  "nietVolBody": "{dienst}: {vrij} plaza(s) libre(s), empieza en {uren} horas."
 },
 "aanbreng": {
  "tipVan": "Te registras gracias a una recomendación de {naam}, un trabajador de ZekerFlex.",
  "tipVanWerker": "Te registras gracias a una recomendación de un trabajador de ZekerFlex."
 }
};
