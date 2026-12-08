-- Los guiones suman la introducción y las charlas de la presentación, y reacomodan los tiempos a 120 minutos.
-- Se conserva el texto de cada bloque existente: solo cambia lo que se indica acá. Los bloques que no figuran se quitan.
-- "vista" nombra un paso de la presentación (src/core/admin/charlas.ts) o una vista del proyector.
create function pg_temp.rearmar(p_actividad text, p_plan jsonb) returns void language sql as $f$
  update public.contenidos set updated_at = now(), valor = (
    select jsonb_agg(coalesce((select b from jsonb_array_elements(valor) b where b ->> 'id' = p.x ->> 'id'), '{}')
                     || p.x || '{"opcional": false}' order by p.o)
    from jsonb_array_elements(p_plan) with ordinality p(x, o))
  where actividad = p_actividad and clave = 'guion'
$f$;

select pg_temp.rearmar('diagnostico', $json$[
  {"id":"bienvenida","minutos":5,"vista":"inicio"},
  {"id":"charla1","titulo":"Qué es la transformación digital","minutos":12,"quien":"A","vista":"que-es","decir":[
    "A: Cuando se dice transformación digital, muchos piensan en comprar un sistema caro o en bailar en una red social. No es eso. Es que el negocio funcione mejor con ayuda de herramientas que, en gran parte, ya están en el bolsillo.",
    "A: Hay tres escalones. El primero es pasar a digital lo que estaba en papel. El segundo es ordenar el proceso: que la venta se anote una sola vez y sirva para el stock, la factura y la compra. El tercero es decidir distinto con lo que quedó registrado. El valor está en los dos últimos.",
    "B: El cliente ya está conectado. En Posadas, 9 de cada 10 hogares tienen internet, y en una encuesta a quienes compran online, el 85% buscó información antes de comprar en un local. Lo digital no le compite al mostrador: le acerca gente.",
    "B: También cambió la forma de pagar. En un solo mes se hicieron en el país 117 millones de pagos con QR por transferencia.",
    "A: Mito uno, es para empresas grandes. Al revés: en un negocio chico cada hora y cada venta pesan más, y para empezar hay herramientas sin costo.",
    "A: Mito dos, acá nos conocemos todos. El que ya los conoce vuelve. El que llega de afuera o busca otra cosa mira primero el celular.",
    "B: Mito tres, no tengo tiempo. Ese tiempo ya se está gastando en repetir precios, buscar papeles y copiar datos.",
    "B: Mito cuatro, ya tengo Instagram y WhatsApp. Tener la cuenta es abrir la puerta; falta responder a tiempo, tener todo al día y saber qué resultó."
  ],"hacer":["Pasar las diapositivas con la flecha o desde el celular","Hacer una pregunta a la sala por cada mito y escuchar un solo caso","No pasarse de tiempo: los mitos se pueden retomar con los datos de la sala"]},
  {"id":"responder","minutos":15},
  {"id":"panorama","minutos":10},
  {"id":"busqueda","minutos":7},
  {"id":"frentes","minutos":6,"vista":"cuatro"},
  {"id":"tema1","minutos":10},
  {"id":"break","minutos":15,"vista":"break"},
  {"id":"charla2","titulo":"Para qué sirven los datos","minutos":8,"quien":"A","vista":"datos","decir":[
    "A: Un dato no es un informe complicado. Es anotar siempre lo mismo, del mismo modo, para poder comparar.",
    "A: Los datos de ventas dicen qué sale, cuándo y qué deja. Sin eso se compra y se promociona a ciegas, y la memoria recuerda lo llamativo, no lo frecuente.",
    "B: Los datos de clientes dicen quién vuelve, qué pide y por qué se fue. Perder a alguien sin saber el motivo es perderlo dos veces.",
    "B: Los números del mes dicen cuánto entró, cuánto salió y cuánto quedó. Vender más no sirve si no queda más.",
    "A: Una condición: los datos de los clientes son de ellos. Se piden con permiso, se avisa para qué son, se cuidan y se borran si lo piden."
  ],"hacer":["Pedir un ejemplo de la sala de una decisión que hoy se toma de memoria","No explicar cómo armar planillas ni sistemas"]},
  {"id":"tema2","minutos":12,"vista":"temas"},
  {"id":"costo","minutos":8},
  {"id":"empezar","minutos":7,"vista":"empezar"},
  {"id":"cierre","minutos":5,"vista":"cierre"}
]$json$);

select pg_temp.rearmar('satisfaccion', $json$[
  {"id":"bienvenida","minutos":5,"vista":"inicio"},
  {"id":"charla1","titulo":"Por qué escuchar al cliente","minutos":12,"quien":"A","vista":"silencio","decir":[
    "A: El cliente que se va casi nunca avisa. No reclama ni discute: compra en otro lado. Que no haya quejas no significa que estén conformes.",
    "A: Escuchar sirve para tres cosas: corregir antes de que se note en las ventas, invertir en lo que de verdad molesta y no tocar lo que la gente valora.",
    "B: Mito uno, si algo anduviera mal me lo dirían. Decir algo incómodo en la cara cuesta, y más cuando se conocen. Hay que ofrecer un modo fácil.",
    "B: Mito dos, ya sé lo que quieren. La experiencia vale, pero escucha sobre todo al que habla. El callado queda afuera.",
    "A: Mito tres, las malas opiniones me perjudican. La opinión existe igual. Una respuesta tranquila y concreta la lee todo el que venga después.",
    "A: Y las reseñas se leen: en una encuesta de Estados Unidos, el 97% de los consultados dijo leer reseñas de negocios locales."
  ],"hacer":["Pasar las diapositivas","Preguntar quién lee reseñas antes de elegir un lugar","Aclarar que la cifra es de Estados Unidos"]},
  {"id":"jugar","minutos":10},
  {"id":"panorama","minutos":8},
  {"id":"promedio","minutos":12},
  {"id":"aspectos","minutos":8},
  {"id":"break","minutos":15,"vista":"break"},
  {"id":"charla2","titulo":"Qué hace útil una opinión","minutos":8,"quien":"B","vista":"momento","decir":[
    "B: No cualquier pregunta sirve. Una opinión es útil cuando se pide en el momento, con la experiencia fresca.",
    "B: Tiene que ser corta: el tiempo del cliente vale.",
    "A: Tiene que tener respuesta: alguien la lee, decide qué hacer y se lo cuenta al cliente. Preguntar y no hacer nada es peor que no preguntar.",
    "A: Y con permiso: se avisa para qué se usan los datos y se borran si lo piden."
  ],"hacer":["Quedarse en los criterios: no explicar cómo armar la encuesta","Preguntar cuándo fue la última encuesta que contestaron y qué pasó después"]},
  {"id":"comentarios","minutos":8},
  {"id":"accion1","minutos":14},
  {"id":"negocio","minutos":15,"vista":"negocio"},
  {"id":"cierre","minutos":5,"vista":"cierre"}
]$json$);

select pg_temp.rearmar('decidir', $json$[
  {"id":"bienvenida","minutos":5,"vista":"inicio"},
  {"id":"charla1","titulo":"Por qué la memoria engaña","minutos":8,"quien":"A","vista":"memoria","decir":[
    "A: Nadie decide al azar: se decide con lo que se recuerda. El problema es que recordamos lo que llama la atención.",
    "A: Lo que más sale se ve todo el día y parece lo más importante. La última semana parece una tendencia. Y cuesta aceptar que algo comprado no se mueve.",
    "B: Mito uno, lo que más vendo es lo que más me deja. Vender y ganar son cuentas distintas.",
    "B: Mito dos, para mirar números necesito un sistema caro. Se empieza anotando siempre lo mismo. Lo difícil es la constancia y saber qué mirar."
  ],"hacer":["Pasar las diapositivas","No adelantar ejemplos del bar: se descubren en la actividad"]},
  {"id":"responder","minutos":10},
  {"id":"ronda1","minutos":8},
  {"id":"segunda","minutos":10},
  {"id":"cambios","minutos":8},
  {"id":"break","minutos":15,"vista":"break"},
  {"id":"charla2","titulo":"La cuenta que importa","minutos":10,"quien":"A","vista":"ganancia","decir":[
    "A: Si algo se vende a 1.000 pesos y venderlo cuesta 600, quedan 400. De esos 400 todavía salen el alquiler, la luz y los sueldos.",
    "A: Lo que aporta un producto en el mes es lo que queda por unidad multiplicado por las unidades vendidas. Por eso algo que sale poco puede sostener el negocio.",
    "B: Ahora el costo sube 20% y el precio no se toca: de 400 quedan 280. La ganancia bajó 30% vendiendo exactamente lo mismo.",
    "B: Y vendiendo lo mismo no se nota en el mostrador. Se nota cuando la plata no alcanza para reponer."
  ],"hacer":["Aclarar que los números del ejemplo son inventados para explicar la cuenta","Preguntar cuándo revisaron por última vez el costo de lo que más venden"]},
  {"id":"numeros","minutos":10},
  {"id":"productos1","minutos":12},
  {"id":"productos2","minutos":10},
  {"id":"negocio","minutos":9},
  {"id":"cierre","minutos":5,"vista":"cierre"}
]$json$);
