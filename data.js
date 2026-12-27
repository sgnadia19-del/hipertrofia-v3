/* ==========================================================================
   HIPERTROFIA V3 — Datos exactos de la rutina
   ========================================================================== */

window.HIPERTROFIA_V3 = {
  name: 'HIPERTROFIA V3',
  guidelines:
    'Calentamiento: 5-8 min + series de aproximación. 1-2 RIR. Aumenta repeticiones y después peso. Jueves y domingo: descanso.',
  restWeekdays: [0, 4], // 0 = Domingo, 4 = Jueves
  days: [
    {
      id: 'push',
      tabLabel: 'Push',
      dayIndexLabel: 'DÍA 1/5',
      weekday: 'LUNES',
      jsWeekday: 1,
      title: 'Push — Empuje',
      focus: 'Pecho, hombros y tríceps',
      duration: '45-55 min estimados',
      totalSets: 17,
      exercises: [
        {
          id: 'push-1',
          key: 'press-banca-barra',
          order: '01',
          name: 'Press de banca con barra',
          sets: 3,
          repRange: '8-12',
          restLabel: '2-3 min',
          restSeconds: 150
        },
        {
          id: 'push-2',
          key: 'press-inclinado-mancuernas',
          order: '02',
          name: 'Press inclinado con mancuernas',
          sets: 3,
          repRange: '8-12',
          restLabel: '2 min',
          restSeconds: 120
        },
        {
          id: 'push-3',
          key: 'cruces-descendentes-polea',
          order: '03',
          name: 'Cruces descendentes en polea',
          sets: 2,
          repRange: '10-15',
          restLabel: '90 s',
          restSeconds: 90
        },
        {
          id: 'push-4',
          key: 'elevaciones-laterales',
          order: '04',
          name: 'Elevaciones laterales',
          sets: 4,
          repRange: '12-20',
          restLabel: '60-90 s',
          restSeconds: 75
        },
        {
          id: 'push-5',
          key: 'extension-triceps-sobre-cabeza',
          order: '05',
          name: 'Extensión de tríceps sobre cabeza',
          sets: 3,
          repRange: '10-15',
          restLabel: '90 s',
          restSeconds: 90
        },
        {
          id: 'push-6',
          key: 'extension-triceps-hacia-abajo',
          order: '06',
          name: 'Extensión de tríceps hacia abajo',
          sets: 2,
          repRange: '10-15',
          restLabel: '60-90 s',
          restSeconds: 75
        }
      ]
    },
    {
      id: 'pull',
      tabLabel: 'Pull',
      dayIndexLabel: 'DÍA 2/5',
      weekday: 'MARTES',
      jsWeekday: 2,
      title: 'Pull — Tirón',
      focus: 'Espalda, hombro posterior y bíceps',
      duration: '45-55 min estimados',
      totalSets: 17,
      exercises: [
        {
          id: 'pull-1',
          key: 'jalon-al-pecho',
          order: '01',
          name: 'Jalón al pecho',
          sets: 3,
          repRange: '8-12',
          restLabel: '2 min',
          restSeconds: 120
        },
        {
          id: 'pull-2',
          key: 'remo-alto-pecho-apoyado',
          order: '02',
          name: 'Remo alto con pecho apoyado',
          sets: 4,
          repRange: '8-12',
          restLabel: '2 min',
          restSeconds: 120
        },
        {
          id: 'pull-3',
          key: 'face-pull-polea',
          order: '03',
          name: 'Face pull en polea',
          sets: 3,
          repRange: '12-15',
          restLabel: '90 s',
          restSeconds: 90
        },
        {
          id: 'pull-4',
          key: 'elevaciones-en-y',
          order: '04',
          name: 'Elevaciones en Y',
          sets: 2,
          repRange: '12-20',
          restLabel: '60-90 s',
          restSeconds: 75
        },
        {
          id: 'pull-5',
          key: 'curl-inclinado-mancuernas',
          order: '05',
          name: 'Curl inclinado con mancuernas',
          sets: 3,
          repRange: '8-12',
          restLabel: '90 s',
          restSeconds: 90
        },
        {
          id: 'pull-6',
          key: 'curl-predicador',
          order: '06',
          name: 'Curl predicador',
          sets: 2,
          repRange: '10-15',
          restLabel: '90 s',
          restSeconds: 90
        }
      ]
    },
    {
      id: 'pierna-a',
      tabLabel: 'Pierna A',
      dayIndexLabel: 'DÍA 3/5',
      weekday: 'MIÉRCOLES',
      jsWeekday: 3,
      title: 'Pierna A — Cuádriceps',
      focus: 'Dominante de rodilla',
      duration: '50-60 min estimados',
      totalSets: 18,
      exercises: [
        {
          id: 'pierna-a-1',
          key: 'sentadilla-barra',
          order: '01',
          name: 'Sentadilla con barra',
          sets: 4,
          repRange: '8-12',
          restLabel: '2-3 min',
          restSeconds: 150
        },
        {
          id: 'pierna-a-2',
          key: 'extension-cuadriceps',
          order: '02',
          name: 'Extensión de cuádriceps',
          sets: 4,
          repRange: '10-15',
          restLabel: '90 s',
          restSeconds: 90
        },
        {
          id: 'pierna-a-3',
          key: 'curl-femoral-sentado',
          order: '03',
          name: 'Curl femoral sentado',
          sets: 2,
          repRange: '12-15',
          restLabel: '90 s',
          restSeconds: 90
        },
        {
          id: 'pierna-a-4',
          key: 'aductores-maquina',
          order: '04',
          name: 'Aductores en máquina (cierre)',
          sets: 3,
          repRange: '12-15',
          restLabel: '60-90 s',
          restSeconds: 75
        },
        {
          id: 'pierna-a-5',
          key: 'gemelos-de-pie',
          order: '05',
          name: 'Gemelos de pie',
          sets: 3,
          repRange: '10-15',
          restLabel: '90 s',
          restSeconds: 90
        },
        {
          id: 'pierna-a-6',
          key: 'elevaciones-punta-pie',
          order: '06',
          name: 'Elevaciones de punta del pie',
          sets: 2,
          repRange: '15-20',
          restLabel: '60 s',
          restSeconds: 60
        }
      ]
    },
    {
      id: 'torso',
      tabLabel: 'Torso',
      dayIndexLabel: 'DÍA 4/5',
      weekday: 'VIERNES',
      jsWeekday: 5,
      title: 'Upper — Torso',
      focus: 'Segundo estímulo del tren superior',
      duration: '50-60 min estimados',
      totalSets: 19,
      exercises: [
        {
          id: 'torso-1',
          key: 'press-inclinado',
          order: '01',
          name: 'Press inclinado',
          sets: 3,
          repRange: '8-12',
          restLabel: '2 min',
          restSeconds: 120
        },
        {
          id: 'torso-2',
          key: 'remo-polea-agarre-neutro',
          order: '02',
          name: 'Remo en polea con agarre neutro',
          sets: 3,
          repRange: '8-12',
          restLabel: '2 min',
          restSeconds: 120
        },
        {
          id: 'torso-3',
          key: 'jalon-al-pecho',
          order: '03',
          name: 'Jalón al pecho',
          sets: 2,
          repRange: '10-12',
          restLabel: '2 min',
          restSeconds: 120
        },
        {
          id: 'torso-4',
          key: 'elevaciones-laterales',
          order: '04',
          name: 'Elevaciones laterales',
          sets: 3,
          repRange: '12-20',
          restLabel: '60-90 s',
          restSeconds: 75
        },
        {
          id: 'torso-5',
          key: 'aperturas-posteriores-polea',
          order: '05',
          name: 'Aperturas posteriores en polea',
          sets: 2,
          repRange: '12-15',
          restLabel: '60-90 s',
          restSeconds: 75
        },
        {
          id: 'torso-6',
          key: 'curl-predicador',
          order: '06',
          name: 'Curl predicador',
          sets: 3,
          repRange: '10-15',
          restLabel: '90 s',
          restSeconds: 90
        },
        {
          id: 'torso-7',
          key: 'extension-triceps-sobre-cabeza',
          order: '07',
          name: 'Extensión de tríceps sobre cabeza',
          sets: 3,
          repRange: '10-15',
          restLabel: '90 s',
          restSeconds: 90
        }
      ]
    },
    {
      id: 'pierna-b',
      tabLabel: 'Pierna B',
      dayIndexLabel: 'DÍA 5/5',
      weekday: 'SÁBADO',
      jsWeekday: 6,
      title: 'Pierna B — Isquiotibiales',
      focus: 'Dominante de cadera y flexión de rodilla',
      duration: '50-60 min estimados',
      totalSets: 19,
      exercises: [
        {
          id: 'pierna-b-1',
          key: 'peso-muerto-rumano-barra',
          order: '01',
          name: 'Peso muerto rumano con barra',
          sets: 3,
          repRange: '8-12',
          restLabel: '2-3 min',
          restSeconds: 150
        },
        {
          id: 'pierna-b-2',
          key: 'curl-femoral-sentado',
          order: '02',
          name: 'Curl femoral sentado',
          sets: 4,
          repRange: '8-12',
          restLabel: '90 s',
          restSeconds: 90
        },
        {
          id: 'pierna-b-3',
          key: 'prensa-piernas',
          order: '03',
          name: 'Prensa de piernas',
          sets: 3,
          repRange: '10-15',
          restLabel: '2 min',
          restSeconds: 120
        },
        {
          id: 'pierna-b-4',
          key: 'abductores-maquina',
          order: '04',
          name: 'Abductores en máquina (apertura)',
          sets: 3,
          repRange: '12-20',
          restLabel: '60-90 s',
          restSeconds: 75
        },
        {
          id: 'pierna-b-5',
          key: 'gemelos-sentado',
          order: '05',
          name: 'Gemelos sentado',
          sets: 4,
          repRange: '12-20',
          restLabel: '90 s',
          restSeconds: 90
        },
        {
          id: 'pierna-b-6',
          key: 'elevaciones-punta-pie',
          order: '06',
          name: 'Elevaciones de punta del pie',
          sets: 2,
          repRange: '15-20',
          restLabel: '60 s',
          restSeconds: 60
        }
      ]
    }
  ]
};
