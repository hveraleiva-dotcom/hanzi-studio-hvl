export interface StrokeRule {
  id: string;
  order: number;
  title: string;
  chineseName: string;
  summary: string;
  explanation: string;
  exampleChars: string[];
}

export interface BasicStrokeInfo {
  id: string;
  nameEs: string;
  pinyin: string;
  chinese: string;
  direction: string;
  exampleChar: string;
  svgPath: string;
}

export const STROKE_ORDER_RULES: StrokeRule[] = [
  {
    id: 'top-to-bottom',
    order: 1,
    title: 'De arriba hacia abajo',
    chineseName: '从上到下 (cóng shàng dào xià)',
    summary: 'Siempre comienza por los trazos superiores y avanza hacia abajo.',
    explanation:
      'Al escribir caracteres apilados verticalmente, se completa primero la parte superior antes de bajar al siguiente bloque.',
    exampleChars: ['三', '工', '言'],
  },
  {
    id: 'left-to-right',
    order: 2,
    title: 'De izquierda a derecha',
    chineseName: '从左到右 (cóng zuǒ dào yòu)',
    summary: 'Escribe primero el componente izquierdo y luego el derecho.',
    explanation:
      'En caracteres divididos lateralmente (como radical a la izquierda y componente a la derecha), completa la mitad izquierda antes de pasar a la derecha.',
    exampleChars: ['你', '好', '明'],
  },
  {
    id: 'horizontal-before-vertical',
    order: 3,
    title: 'Horizontal antes que vertical',
    chineseName: '先横后竖 (xiān héng hòu shù)',
    summary: 'Cuando se cruzan un trazo horizontal y uno vertical, el horizontal va primero.',
    explanation:
      'Es una de las reglas más frecuentes: dibuja la línea horizontal de izquierda a derecha y luego crúzala con la vertical de arriba hacia abajo.',
    exampleChars: ['十', '土', '干'],
  },
  {
    id: 'pie-before-na',
    order: 4,
    title: 'Diagonal izquierda (撇) antes que derecha (捺)',
    chineseName: '先撇后捺 (xiān piě hòu nà)',
    summary: 'El trazo diagonal descendente a la izquierda precede al diagonal hacia la derecha.',
    explanation:
      'En figuras simétricas abiertas hacia abajo, se traza primero la caída hacia la izquierda y luego el apoyo hacia la derecha.',
    exampleChars: ['人', '大', '木'],
  },
  {
    id: 'outside-to-inside',
    order: 5,
    title: 'De afuera hacia adentro',
    chineseName: '从外到内 (cóng wài dào nèi)',
    summary: 'Construye primero el marco exterior antes de rellenar el interior.',
    explanation:
      'En estructuras abiertas por abajo o por un lado, dibuja el borde exterior primero y luego los trazos internos.',
    exampleChars: ['月', '同', '风'],
  },
  {
    id: 'inside-before-closing',
    order: 6,
    title: 'Adentro primero y cerrar al final',
    chineseName: '先里头后封口 (xiān lǐtou hòu fēngkǒu)',
    summary: 'Si el carácter es una caja cerrada, rellena el interior antes de dibujar la base que la cierra.',
    explanation:
      'Imagina que construyes una habitación: primero haces las paredes izquierda, arriba y derecha, colocas lo de adentro y al final cierras la puerta inferior.',
    exampleChars: ['日', '国', '回'],
  },
  {
    id: 'center-before-sides',
    order: 7,
    title: 'Centro antes que los lados',
    chineseName: '先中间后两边 (xiān zhōngjiān hòu liǎngbiān)',
    summary: 'En caracteres simétricos respecto a un eje central, traza primero el centro.',
    explanation:
      'El eje vertical central establece la simetría y luego se añaden el lado izquierdo y el lado derecho.',
    exampleChars: ['小', '水', '山'],
  },
  {
    id: 'dot-last-or-top-left',
    order: 8,
    title: 'El punto superior va primero; el punto derecho/interno va al final',
    chineseName: '点在上先写，点在右上后写',
    summary: 'Los puntos de adorno arriba-derecha o dentro suelen ser el último toque.',
    explanation:
      'Si el punto corona el carácter (como en 文 o 六) va primero; si es un punto lateral o interior (como en 我, 玉 o 书), se deja para el final.',
    exampleChars: ['文', '我', '书'],
  },
];

export const BASIC_STROKES: BasicStrokeInfo[] = [
  {
    id: 'heng',
    nameEs: 'Horizontal (Héng)',
    pinyin: 'héng',
    chinese: '横',
    direction: 'De izquierda a derecha →',
    exampleChar: '一',
    svgPath: 'M 18 50 L 82 50',
  },
  {
    id: 'shu',
    nameEs: 'Vertical (Shù)',
    pinyin: 'shù',
    chinese: '竖',
    direction: 'De arriba hacia abajo ↓',
    exampleChar: '十',
    svgPath: 'M 50 16 L 50 84',
  },
  {
    id: 'pie',
    nameEs: 'Diagonal izquierda (Piě)',
    pinyin: 'piě',
    chinese: '撇',
    direction: 'De arriba derecha hacia abajo izquierda ↙',
    exampleChar: '人',
    svgPath: 'M 68 18 Q 56 54 24 82',
  },
  {
    id: 'na',
    nameEs: 'Diagonal derecha (Nà)',
    pinyin: 'nà',
    chinese: '捺',
    direction: 'De arriba izquierda hacia abajo derecha ↘',
    exampleChar: '大',
    svgPath: 'M 28 24 Q 52 58 84 80',
  },
  {
    id: 'dian',
    nameEs: 'Punto (Diǎn)',
    pinyin: 'diǎn',
    chinese: '点',
    direction: 'Pequeño trazo corto descendente ↘',
    exampleChar: '六',
    svgPath: 'M 42 32 Q 52 46 60 62',
  },
  {
    id: 'ti',
    nameEs: 'Ascendente (Tí)',
    pinyin: 'tí',
    chinese: '提',
    direction: 'De abajo izquierda hacia arriba derecha ↗',
    exampleChar: '地',
    svgPath: 'M 22 72 L 78 34',
  },
  {
    id: 'zhe',
    nameEs: 'Quiebre / Ángulo (Zhé)',
    pinyin: 'zhé',
    chinese: '折',
    direction: 'Horizontal seguido de giro vertical sin levantar →↓',
    exampleChar: '口',
    svgPath: 'M 24 26 L 74 26 L 74 78',
  },
  {
    id: 'gou',
    nameEs: 'Gancho (Gōu)',
    pinyin: 'gōu',
    chinese: '钩',
    direction: 'Termina con un pequeño gancho firme al final ↓↖',
    exampleChar: '小',
    svgPath: 'M 54 18 L 54 78 L 34 64',
  },
];
