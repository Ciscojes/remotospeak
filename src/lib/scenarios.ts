import { ScenarioDefinition } from "@/types";

export const INTERVIEW_SCENARIOS: ScenarioDefinition[] = [
  {
    id: "virtual_assistant",
    mode: "interview",
    titleEs: "Asistente Virtual / Ops",
    roleEn: "Executive Virtual Assistant",
    descriptionEs: "Organización de agendas, trato con clientes de EE. UU., priorización y autonomía remota.",
    badgeEs: "Alta demanda USD",
    defaultQuestions: [
      {
        id: "va-1",
        englishPrompt:
          "Tell me a little about your background as a Virtual Assistant and what tools you use daily to stay organized.",
        spanishHint:
          "Cuéntame un poco sobre tu experiencia como Asistente Virtual y qué herramientas usas a diario para organizarte.",
        tipInSpanish:
          "Menciona años de experiencia, 2-3 herramientas clave (Notion, Slack, Google Workspace) y el impacto que logras.",
      },
      {
        id: "va-2",
        englishPrompt:
          "Imagine two urgent tasks come in at the exact same time from different team members. How do you decide what to handle first?",
        spanishHint:
          "Imagina que llegan dos tareas urgentes al mismo tiempo de distintas personas. ¿Cómo decides cuál atender primero?",
        tipInSpanish:
          "Explica que evalúas impacto/fecha límite y comunicas tiempos claros rápidamente para no dejar a nadie esperando.",
      },
      {
        id: "va-3",
        englishPrompt:
          "Tell me about a time you noticed a repetitive process and made it faster or easier for your manager or client.",
        spanishHint:
          "Cuéntame de alguna ocasión en que notaste un proceso repetitivo y lo hiciste más rápido o sencillo para tu jefe o cliente.",
        tipInSpanish:
          "Usa una historia corta: cuál era el problema, qué plantilla o automatización creaste y cuánto tiempo ahorraste.",
      },
    ],
  },
  {
    id: "customer_support",
    mode: "interview",
    titleEs: "Soporte al Cliente",
    roleEn: "Customer Support Specialist",
    descriptionEs: "Empatía en inglés, manejo de clientes frustrados, tickets y resolución clara.",
    badgeEs: "Entrada rápida remoto",
    defaultQuestions: [
      {
        id: "cs-1",
        englishPrompt:
          "Walk me through your experience in customer support and why you enjoy helping customers remotely.",
        spanishHint:
          "Cuéntame sobre tu experiencia en soporte al cliente y por qué disfrutas ayudar a usuarios de forma remota.",
        tipInSpanish:
          "Destaca los canales que dominas (chat, email, llamadas), tu paciencia y cómo conviertes problemas en buenas experiencias.",
      },
      {
        id: "cs-2",
        englishPrompt:
          "How would you handle an angry customer who is demanding an immediate refund for a bug our team is still fixing?",
        spanishHint:
          "¿Cómo manejarías a un cliente molesto que exige un reembolso inmediato por un error que el equipo aún está corrigiendo?",
        tipInSpanish:
          "Primero valida su frustración con empatía, explica con transparencia qué está haciendo el equipo y ofrece seguimiento puntual.",
      },
      {
        id: "cs-3",
        englishPrompt:
          "What do you do when a customer asks a technical question and you honestly don't know the answer right away?",
        spanishHint:
          "¿Qué haces cuando un cliente hace una pregunta técnica y sinceramente no sabes la respuesta en ese momento?",
        tipInSpanish:
          "Evita decir 'I don't know' a secas; muestra cómo investigas internamente y le das una respuesta segura sin inventar.",
      },
    ],
  },
  {
    id: "sales",
    mode: "interview",
    titleEs: "Ventas / SDR / Closer",
    roleEn: "Sales Development Representative (SDR)",
    descriptionEs: "Prospección en frío, manejo de objeciones, descubrimiento de valor y cierre B2B.",
    badgeEs: "Base + Comisiones USD",
    defaultQuestions: [
      {
        id: "sales-1",
        englishPrompt:
          "Tell me about your sales experience and the type of results or quotas you've achieved in previous roles.",
        spanishHint:
          "Háblame de tu experiencia en ventas y del tipo de metas o resultados que has logrado en puestos anteriores.",
        tipInSpanish:
          "Comparte números concretos (llamadas, reuniones agendadas o porcentaje de cuota cumplida) con seguridad y naturalidad.",
      },
      {
        id: "sales-2",
        englishPrompt:
          "When a prospect tells you 'We don't have budget right now,' how do you usually respond without sounding pushy?",
        spanishHint:
          "Cuando un prospecto te dice 'No tenemos presupuesto ahora mismo', ¿cómo sueles responder sin sonar insistente?",
        tipInSpanish:
          "Muestra empatía, haz una pregunta abierta para entender si es un tema de timing o de valor percibido.",
      },
      {
        id: "sales-3",
        englishPrompt:
          "How do you stay motivated on slow weeks when prospects aren't replying to your calls or emails?",
        spanishHint:
          "¿Cómo mantienes la motivación en semanas lentas cuando los prospectos no responden tus llamadas o correos?",
        tipInSpanish:
          "Habla de disciplina en tu sistema diario, probar nuevos ángulos de mensaje y analizar qué sí funcionó antes.",
      },
    ],
  },
  {
    id: "tech",
    mode: "interview",
    titleEs: "Tecnología / Desarrollo",
    roleEn: "Software Engineer / Tech Specialist",
    descriptionEs: "Explicar decisiones técnicas sin trabarte, colaboración asíncrona y resolución de bugs.",
    badgeEs: "Top salarios LATAM",
    defaultQuestions: [
      {
        id: "tech-1",
        englishPrompt:
          "Can you tell me about a recent project you built or contributed to, and what your specific role was?",
        spanishHint:
          "¿Puedes contarme sobre un proyecto reciente que hayas construido o en el que colaboraste, y cuál fue tu rol específico?",
        tipInSpanish:
          "Di en 1 frase qué hacía el producto, tu stack principal y un reto concreto que tú resolviste directamente.",
      },
      {
        id: "tech-2",
        englishPrompt:
          "Tell me about a tricky bug or production issue you faced recently. How did you debug and solve it?",
        spanishHint:
          "Cuéntame sobre un bug difícil o incidente en producción que enfrentaste hace poco. ¿Cómo lo diagnosticaste y resolviste?",
        tipInSpanish:
          "Estructura tu respuesta: síntoma -> cómo aislaste la causa raíz -> solución aplicada -> cómo evitaste que se repitiera.",
      },
      {
        id: "tech-3",
        englishPrompt:
          "How do you communicate technical trade-offs or delays to a non-technical product manager or client?",
        spanishHint:
          "¿Cómo comunicas decisiones técnicas o retrasos a un Product Manager o cliente que no es técnico?",
        tipInSpanish:
          "Enfócate en traducir complejidad técnica a impacto para el usuario, tiempos claros y opciones concretas.",
      },
    ],
  },
  {
    id: "general",
    mode: "interview",
    titleEs: "Entrevista Remota General",
    roleEn: "Remote Professional",
    descriptionEs: "Las preguntas clásicas de cultura remota, comunicación asíncrona y fortalezas.",
    badgeEs: "Ideal para empezar",
    defaultQuestions: [
      {
        id: "gen-1",
        englishPrompt:
          "Tell me about yourself and why you're interested in working remotely with an international team.",
        spanishHint:
          "Háblame de ti y de por qué te interesa trabajar en remoto con un equipo internacional.",
        tipInSpanish:
          "Usa la fórmula Presente -> Pasado relevante -> Por qué este rol remoto encaja con tu forma de trabajar.",
      },
      {
        id: "gen-2",
        englishPrompt:
          "Working remotely requires strong self-management. How do you structure your workday and communicate progress?",
        spanishHint:
          "Trabajar remoto exige mucha autogestión. ¿Cómo estructuras tu día laboral y comunicas tus avances?",
        tipInSpanish:
          "Menciona comunicación proactiva (updates escritos, avisar temprano si hay bloqueos) y bloques de enfoque.",
      },
      {
        id: "gen-3",
        englishPrompt:
          "What would your previous manager or teammates say is your biggest strength when working together?",
        spanishHint:
          "¿Cuál dirían tu jefe o compañeros anteriores que es tu mayor fortaleza al trabajar en equipo?",
        tipInSpanish:
          "Elige una cualidad real (confiabilidad, claridad, proactividad) y apóyala con un ejemplo corto de la vida real.",
      },
    ],
  },
];

export const DAILY_WORK_SCENARIOS: ScenarioDefinition[] = [
  {
    id: "daily_standup",
    mode: "daily_work",
    titleEs: "Daily Standup (Reunión diaria)",
    roleEn: "Team Daily Standup",
    descriptionEs: "Explica qué hiciste ayer, qué harás hoy y si tienes bloqueos en menos de 60 segundos.",
    badgeEs: "Uso diario real",
    defaultQuestions: [
      {
        id: "standup-1",
        englishPrompt:
          "Good morning! Let's go around the room—what did you wrap up yesterday, and what's your main focus for today?",
        spanishHint:
          "¡Buenos días! Vamos por turnos: ¿qué terminaste ayer y cuál es tu enfoque principal para hoy?",
        tipInSpanish:
          "Usa verbos concretos en pasado ('Yesterday I finished/updated...') y planes claros ('Today I'm focusing on...').",
      },
      {
        id: "standup-2",
        englishPrompt:
          "Are you running into any blockers right now, or do you need anything from another team to keep moving?",
        spanishHint:
          "¿Tienes algún bloqueo en este momento o necesitas algo de otro equipo para seguir avanzando?",
        tipInSpanish:
          "Si tienes un bloqueo, dilo sin disculparte de más: qué necesitas, de quién y qué avanzarás mientras tanto.",
      },
      {
        id: "standup-3",
        englishPrompt:
          "Quick check: do you think your current task will be ready by Friday, or should we adjust expectations?",
        spanishHint:
          "Consulta rápida: ¿crees que tu tarea actual estará lista el viernes o deberíamos ajustar expectativas?",
        tipInSpanish:
          "En EE. UU. valoran avisar a tiempo: confirma qué parte sí estará lista y si hay algún riesgo específico.",
      },
    ],
  },
  {
    id: "ask_clarification",
    mode: "daily_work",
    titleEs: "Pedir aclaración a tu jefe nativo",
    roleEn: "1-on-1 / Slack Huddle with Manager",
    descriptionEs: "Pide que repitan o aclaren prioridades cuando hablaron muy rápido, sin sonar inseguro.",
    badgeEs: "Cero miedo a preguntar",
    defaultQuestions: [
      {
        id: "clarify-1",
        englishPrompt:
          "So yeah, just revamp the onboarding deck, loop in Sarah if needed, and ship a rough draft EOD—does that make sense?",
        spanishHint:
          "Tu jefe habló rápido usando modismos ('revamp', 'loop in', 'EOD'). Confirma lo que entendiste y pide aclarar el alcance.",
        tipInSpanish:
          "Usa 'Just to make sure we're on the same page...' para parafrasear y confirmar qué significa exactamente 'rough draft'.",
      },
      {
        id: "clarify-2",
        englishPrompt:
          "You received two conflicting instructions in Slack from your manager and another lead. Ask your manager to clarify the priority.",
        spanishHint:
          "Recibiste dos instrucciones opuestas en Slack de tu jefe y otro líder. Pídele a tu jefe aclarar cuál va primero.",
        tipInSpanish:
          "Explica ambas solicitudes en 2 frases neutrales y pregunta: 'Which one would you like me to prioritize today?'",
      },
      {
        id: "clarify-3",
        englishPrompt:
          "Your manager spoke very fast on a noisy call and you missed the second half of what they asked. Ask them professionally to repeat it.",
        spanishHint:
          "Tu jefe habló muy rápido o se cortó el audio y perdiste la segunda mitad. Pídele con naturalidad que lo repita.",
        tipInSpanish:
          "En lugar de pedir perdón tres veces, di natural: 'Sorry, the audio cut out for a second—could you repeat that last part?'",
      },
    ],
  },
  {
    id: "give_report",
    mode: "daily_work",
    titleEs: "Dar reporte semanal o explicar retraso",
    roleEn: "Weekly Sync / Client Update",
    descriptionEs: "Presenta resultados de la semana o comunica un contratiempo transmitiendo control profesional.",
    badgeEs: "Confianza ejecutiva",
    defaultQuestions: [
      {
        id: "report-1",
        englishPrompt:
          "Give me a quick 1-minute summary of the main wins from this week and what metrics or tasks moved forward.",
        spanishHint:
          "Dame un resumen rápido de 1 minuto con los principales logros de esta semana y qué métricas o tareas avanzaron.",
        tipInSpanish:
          "Empieza por el titular ('Overall, it was a productive week—we completed X and improved Y') y cierra con el siguiente paso.",
      },
      {
        id: "report-2",
        englishPrompt:
          "A deliverable promised for today is going to take one extra day. Update your US manager proactively and calmly.",
        spanishHint:
          "Un entregable prometido para hoy tomará un día extra. Avísale a tu jefe en EE. UU. de forma proactiva y tranquila.",
        tipInSpanish:
          "Avisa temprano ('Quick heads-up on...'), di qué ya está listo (ej. 80%), por qué toma un día más y la nueva hora exacta.",
      },
      {
        id: "report-3",
        englishPrompt:
          "You noticed an issue that is hurting team productivity or customer satisfaction. Propose a simple improvement to your lead.",
        spanishHint:
          "Notaste un problema que afecta al equipo o a los clientes. Propón una mejora sencilla a tu líder en inglés.",
        tipInSpanish:
          "Plantea la observación con datos breves ('I noticed we spend a lot of time on X') y sugiere una prueba pequeña ('What if we try Y?').",
      },
    ],
  },
];

export const ALL_SCENARIOS: ScenarioDefinition[] = [
  ...INTERVIEW_SCENARIOS,
  ...DAILY_WORK_SCENARIOS,
];

export function getScenarioById(id: string): ScenarioDefinition {
  return (
    ALL_SCENARIOS.find((scenario) => scenario.id === id) ?? INTERVIEW_SCENARIOS[0]
  );
}
