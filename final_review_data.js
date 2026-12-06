/* =============================================================================
   final_review_data.js — reminders and hints for the Final Exam Review.
   The questions themselves are the hub's own bank (content.js + bank_plus*.js),
   the same bank Smith's Challenge (the game show) draws from, so Monday's review
   practises exactly what Tuesday's show asks.

   For every unit:
     must  — 5–6 "must-know" reminders: memory hooks and the traps exams use.
     hints — one hint per bank topic (k = keywords used to place questions that
             have no topic tag), shown when a student taps 💡 Hint.
     hint  — a fallback hint for the unit.
   Every string is [English, Español].

   Standards (checked Dec 2026):
     Economics Honors — Florida SS.912.E (economics) and SS.912.FL.1–6 (financial
       literacy: attitudes, earning income, buying, saving, credit, investing).
     U.S. Government Honors — Florida SS.912.CG.1–4 (civics and government).
     AP Macroeconomics — College Board CED units 1–6 (MC weights 5–10, 12–17,
       17–27, 18–23, 20–30, 10–13 %).
     AP U.S. Government — College Board CED units 1–5 (MC weights 15–22, 25–36,
       13–18, 10–15, 20–27 %), incl. the 2026-27 added documents (Federalist 39,
       Emancipation Proclamation, Gettysburg Address, Wealth of Nations).
   ============================================================================= */
window.FINAL_REVIEW = {
  courses: {
    "econ-h": {std:"Florida SS.912.E & SS.912.FL", exam:["Economics Honors Final (CFE)","Final de Economía Honores (CFE)"]},
    "us-gov": {std:"Florida SS.912.CG", exam:["U.S. Government Honors Final (CFE)","Final de Gobierno Honores (CFE)"]},
    "ap-econ": {std:"AP Macroeconomics CED", exam:["AP Macroeconomics Final","Final de Macroeconomía AP"],
      weights:{"ap-m1":"5–10%","ap-m2":"12–17%","ap-m3":"17–27%","ap-m4":"18–23%","ap-m5":"20–30%","ap-m6":"10–13%"}},
    "ap-gov": {std:"AP U.S. Government CED", exam:["AP U.S. Government Final","Final de Gobierno AP"],
      weights:{"apg-u1":"15–22%","apg-u2":"25–36%","apg-u3":"13–18%","apg-u4":"10–15%","apg-u5":"20–27%"}}
  },

  /* test-taking reminders shown between questions and on the session screen */
  tips: [
    ["Read the question twice. Circle NOT, EXCEPT and LEAST: they flip what you're looking for.","Lee la pregunta dos veces. Fíjate en NO, EXCEPTO y MENOS: cambian lo que buscas."],
    ["Knock out two wrong answers first. Picking between two is much easier than four.","Elimina primero dos respuestas incorrectas. Elegir entre dos es mucho más fácil que entre cuatro."],
    ["Be suspicious of ALWAYS and NEVER. Real answers are usually less extreme.","Desconfía de SIEMPRE y NUNCA. Las respuestas correctas suelen ser menos extremas."],
    ["Answer the question in your head BEFORE you look at the choices.","Responde en tu cabeza ANTES de mirar las opciones."],
    ["Don't change an answer unless you find a clear reason. First instincts are usually right when you studied.","No cambies una respuesta sin una razón clara. Si estudiaste, tu primera idea suele ser correcta."],
    ["Never leave one blank. A guess has a chance; a blank has none.","Nunca dejes una en blanco. Adivinar tiene una oportunidad; en blanco, ninguna."],
    ["Scenario question? Strip the story away and ask: which idea is this really about?","¿Pregunta de escenario? Quita la historia y pregúntate: ¿de qué idea se trata realmente?"],
    ["Economics: draw the graph in the margin, even for multiple choice. Which curve moves, and which way?","Economía: dibuja la gráfica al margen, aunque sea de opción múltiple. ¿Qué curva se mueve y hacia dónde?"]
  ],

  units: {
  /* ===================================================== AP MACROECONOMICS */
  "ap-m1": {
    must: [
      ["Opportunity cost = the ONE next-best thing you give up, not everything you gave up.","Costo de oportunidad = la UNA mejor alternativa que sacrificas, no todo lo que dejaste."],
      ["PPC: ON the curve = efficient · INSIDE = unemployed resources · OUTSIDE = impossible today.","CPP: SOBRE la curva = eficiente · DENTRO = recursos desempleados · FUERA = imposible hoy."],
      ["Bowed-out PPC = increasing opportunity cost (resources aren't equally good at both). Straight line = constant cost.","CPP curvada hacia afuera = costo de oportunidad creciente. Línea recta = costo constante."],
      ["Comparative advantage = the LOWER opportunity cost, not the bigger output. Output problems: \"OOO: Output, Other goes Over.\"","Ventaja comparativa = el MENOR costo de oportunidad, no la mayor producción. Problemas de producción: \"lo Otro va arriba\"."],
      ["Trade helps both sides only when the terms of trade fall BETWEEN their two opportunity costs.","El comercio beneficia a ambos solo si los términos de intercambio quedan ENTRE sus dos costos de oportunidad."]
    ],
    hint:["Find the opportunity cost first: what is given up for one more unit?","Primero encuentra el costo de oportunidad: ¿qué se sacrifica por una unidad más?"],
    hints: {
      costs:{k:"scarcity opportunity cost trade-off choice", t:["Ask: what is the single next-best option given up? Money isn't the only cost; time counts too.","Pregunta: ¿cuál es la mejor alternativa sacrificada? El dinero no es el único costo; el tiempo también cuenta."]},
      ppc:{k:"ppc production possibilities curve point inside outside", t:["Place the point: on, inside, or outside the curve? Does the event MOVE the point or SHIFT the whole curve?","Ubica el punto: ¿sobre, dentro o fuera de la curva? ¿El evento MUEVE el punto o DESPLAZA toda la curva?"]},
      trade:{k:"comparative absolute advantage specialize terms", t:["Compute each side's opportunity cost. Lower opportunity cost = comparative advantage. Output: Other goes Over.","Calcula el costo de oportunidad de cada lado. Menor costo = ventaja comparativa. Producción: lo Otro va arriba."]},
      growth:{k:"growth shift outward technology capital resources", t:["Growth = more resources, better technology or more capital, so the WHOLE curve shifts out. Unemployment just moves you inside.","Crecimiento = más recursos, mejor tecnología o más capital: TODA la curva se desplaza hacia afuera. El desempleo solo te mueve hacia adentro."]}
    }},
  "ap-m2": {
    must: [
      ["GDP = C + I + G + (X − M). Count only NEW, FINAL goods made INSIDE the country this year.","PIB = C + I + G + (X − M). Solo bienes NUEVOS y FINALES hechos DENTRO del país este año."],
      ["NOT in GDP: used goods, stocks and bonds, transfer payments, intermediate goods, illegal or unpaid work.","NO cuentan en el PIB: bienes usados, acciones y bonos, transferencias, bienes intermedios, trabajo ilegal o no pagado."],
      ["Real GDP = nominal GDP ÷ price index × 100. Real takes inflation out.","PIB real = PIB nominal ÷ índice de precios × 100. El real quita la inflación."],
      ["Unemployment rate = unemployed ÷ LABOR FORCE × 100. Discouraged workers are NOT in the labor force.","Tasa de desempleo = desempleados ÷ FUERZA LABORAL × 100. Los trabajadores desalentados NO están en la fuerza laboral."],
      ["Frictional (between jobs) + structural (skills mismatch) = natural rate. Cyclical = caused by recession.","Friccional (entre empleos) + estructural (habilidades) = tasa natural. Cíclico = causado por la recesión."],
      ["Unexpected inflation hurts lenders, savers and fixed incomes; helps borrowers. Real rate = nominal − inflation.","La inflación inesperada perjudica a prestamistas, ahorradores e ingresos fijos; ayuda a los deudores. Tasa real = nominal − inflación."]
    ],
    hint:["Which measure is this: output (GDP), jobs (unemployment) or prices (inflation)?","¿Qué medida es: producción (PIB), empleo (desempleo) o precios (inflación)?"],
    hints: {
      gdp:{k:"gdp counted included final goods expenditure", t:["Ask: was it NEW, FINAL, and made INSIDE the country this year? If not, it's not in GDP.","Pregunta: ¿es NUEVO, FINAL y hecho DENTRO del país este año? Si no, no está en el PIB."]},
      unemp:{k:"unemployment labor force discouraged frictional structural cyclical", t:["Labor force = employed + unemployed AND looking. Name the type: between jobs, wrong skills, or recession?","Fuerza laboral = empleados + desempleados que BUSCAN. ¿Qué tipo: entre empleos, habilidades, o recesión?"]},
      prices:{k:"cpi inflation price index deflator real nominal", t:["Price index = basket cost now ÷ basket cost in the base year × 100. Inflation rate = % change in the index.","Índice = costo de la canasta hoy ÷ costo en el año base × 100. Inflación = % de cambio del índice."]},
      cycle:{k:"business cycle peak trough recession expansion", t:["Expansion → peak → contraction → trough. In a contraction, real GDP falls and cyclical unemployment rises.","Expansión → pico → contracción → valle. En la contracción, el PIB real baja y sube el desempleo cíclico."]}
    }},
  "ap-m3": {
    must: [
      ["AD shifts with C + I + G + Xn. A change in the price level moves ALONG AD; it doesn't shift it.","La DA se desplaza con C + I + G + XN. Un cambio en el nivel de precios es un movimiento A LO LARGO de la DA."],
      ["SRAS shifts with input prices, productivity and supply shocks. Costs UP → SRAS LEFT.","La OACP se desplaza con costos de insumos, productividad y choques. Costos ARRIBA → OACP a la IZQUIERDA."],
      ["LRAS is vertical at full-employment output. Only growth (resources, technology, capital) moves it.","La OALP es vertical en el producto de pleno empleo. Solo el crecimiento la mueve."],
      ["Spending multiplier = 1 ÷ MPS. Tax multiplier = −MPC ÷ MPS (always one smaller than the spending multiplier).","Multiplicador del gasto = 1 ÷ PMgA. Multiplicador de impuestos = −PMgC ÷ PMgA (siempre uno menor)."],
      ["Recession → expansionary fiscal policy: ↑G or ↓T. Inflation → contractionary: ↓G or ↑T.","Recesión → política fiscal expansiva: ↑G o ↓T. Inflación → contractiva: ↓G o ↑T."],
      ["Automatic stabilizers (unemployment benefits, progressive taxes) kick in without Congress voting.","Los estabilizadores automáticos (subsidios de desempleo, impuestos progresivos) actúan sin votación del Congreso."]
    ],
    hint:["Draw AD–AS. Which curve does this event move: AD (spending) or SRAS (costs)?","Dibuja DA–OA. ¿Qué curva mueve este evento: DA (gasto) u OACP (costos)?"],
    hints: {
      ad:{k:"aggregate demand consumption investment spending ad", t:["AD = C + I + G + Xn. More spending by anyone → AD right. Input costs are an SRAS story, not AD.","DA = C + I + G + XN. Más gasto de cualquiera → DA a la derecha. Los costos de insumos afectan la OACP, no la DA."]},
      as:{k:"aggregate supply sras lras wages oil input productivity", t:["Costs up → SRAS left (stagflation). Productivity up → SRAS right. LRAS only moves with growth.","Costos arriba → OACP izquierda (estanflación). Productividad arriba → OACP derecha. La OALP solo se mueve con crecimiento."]},
      fiscal:{k:"fiscal government spending taxes stabilizer deficit", t:["Fiscal = Congress + President (G and T). Fight a recession by raising G or cutting T; reverse it for inflation.","Fiscal = Congreso + Presidente (G y T). Contra recesión: subir G o bajar T; al revés contra la inflación."]},
      mult:{k:"multiplier mpc mps", t:["Multiplier = 1 ÷ MPS. Total change = initial change × multiplier. Taxes: −MPC ÷ MPS.","Multiplicador = 1 ÷ PMgA. Cambio total = cambio inicial × multiplicador. Impuestos: −PMgC ÷ PMgA."]}
    }},
  "ap-m4": {
    must: [
      ["Money: medium of exchange, unit of account, store of value. M1 = the most liquid (cash, checking, savings deposits); M2 = M1 + small CDs and money market funds.","Dinero: medio de cambio, unidad de cuenta, depósito de valor. M1 = lo más líquido (efectivo, cuentas corrientes y de ahorro); M2 = M1 + CD pequeños y fondos del mercado monetario."],
      ["Money multiplier = 1 ÷ reserve requirement. New loans start from EXCESS reserves.","Multiplicador monetario = 1 ÷ encaje legal. Los préstamos nuevos salen de las reservas EXCEDENTES."],
      ["Fed tools: interest on reserves, open-market operations, discount rate. BUY bonds = BIGGER money supply; SELL = smaller.","Herramientas de la Fed: interés sobre reservas, operaciones de mercado abierto, tasa de descuento. COMPRAR bonos = MÁS dinero; VENDER = menos."],
      ["Expansionary monetary policy: interest rate ↓ → investment ↑ → AD right. Contractionary does the reverse.","Política monetaria expansiva: tasa ↓ → inversión ↑ → DA derecha. La contractiva hace lo contrario."],
      ["Money market: nominal rate on the axis; MS is vertical (set by the Fed). Loanable funds: REAL rate on the axis.","Mercado de dinero: tasa nominal en el eje; la OM es vertical. Fondos prestables: tasa REAL en el eje."]
    ],
    hint:["Follow the chain: Fed action → money supply → interest rate → investment → AD.","Sigue la cadena: acción de la Fed → oferta monetaria → tasa de interés → inversión → DA."],
    hints: {
      money:{k:"money function medium exchange store value unit account m1 m2 liquid", t:["Sort by liquidity: cash and checking are M1; small savings time deposits and money market funds join in M2.","Ordena por liquidez: efectivo y cuentas corrientes son M1; depósitos a plazo pequeños y fondos monetarios entran en M2."]},
      fed:{k:"federal reserve open market discount rate reserve requirement interest on reserves", t:["Buy bonds = Big money supply. Lower discount rate or interest on reserves = easier money.","Comprar bonos = más dinero. Bajar la tasa de descuento o el interés sobre reservas = dinero más fácil."]},
      monpol:{k:"monetary policy interest rate expansionary contractionary", t:["Recession: the Fed lowers rates (buys bonds). Inflation: raises rates (sells bonds). Rates move investment, which moves AD.","Recesión: la Fed baja tasas (compra bonos). Inflación: sube tasas (vende bonos). Las tasas mueven la inversión y la DA."]},
      bank:{k:"bank reserves deposit loan balance sheet multiplier", t:["Required reserves = deposit × reserve ratio. Excess reserves can be loaned; × the multiplier for the banking system.","Reservas obligatorias = depósito × encaje. Las excedentes se prestan; × multiplicador para todo el sistema."]},
      lf:{k:"loanable funds saving borrowing real interest crowding money market demand", t:["Which market? Money market (nominal rate, the Fed sets MS) or loanable funds (real rate, savers vs. borrowers)?","¿Qué mercado? Dinero (tasa nominal, la Fed fija la OM) o fondos prestables (tasa real, ahorradores vs. deudores)."]}
    }},
  "ap-m5": {
    must: [
      ["Short-run Phillips curve: an inflation–unemployment trade-off. AD shifts move you ALONG it.","Curva de Phillips de corto plazo: intercambio inflación–desempleo. Los desplazamientos de DA te mueven A LO LARGO."],
      ["SRAS shifts move the whole SRPC: SRAS left → SRPC right (higher inflation AND unemployment).","Los desplazamientos de la OACP mueven toda la CPCP: OACP izquierda → CPCP derecha (más inflación Y desempleo)."],
      ["Long-run Phillips curve is vertical at the natural rate of unemployment: no long-run trade-off.","La curva de Phillips de largo plazo es vertical en la tasa natural: no hay intercambio a largo plazo."],
      ["M × V = P × Y. With V and Y steady, more money → higher prices. In the long run money is neutral.","M × V = P × Y. Con V e Y estables, más dinero → precios más altos. A largo plazo el dinero es neutral."],
      ["Deficit = one year's shortfall; debt = all past deficits added up. Government borrowing ↑ real rate → crowds out private investment.","Déficit = faltante de un año; deuda = suma de déficits pasados. El endeudamiento público ↑ la tasa real → desplaza la inversión privada."],
      ["Long-run growth = productivity: physical capital, human capital, technology → LRAS right, PPC out.","Crecimiento a largo plazo = productividad: capital físico, capital humano, tecnología → OALP derecha, CPP hacia afuera."]
    ],
    hint:["Short run or long run? In the long run, unemployment returns to its natural rate.","¿Corto o largo plazo? A largo plazo, el desempleo vuelve a su tasa natural."],
    hints: {
      pc:{k:"phillips curve inflation unemployment trade-off srpc lrpc", t:["AD change → move along the SRPC. Supply shock → the SRPC shifts. The LRPC sits at the natural rate.","Cambio en DA → movimiento a lo largo de la CPCP. Choque de oferta → la CPCP se desplaza. La CPLP está en la tasa natural."]},
      qtm:{k:"quantity theory money growth velocity mv=py neutral", t:["Use M×V = P×Y: inflation ≈ money growth − real GDP growth (when V is stable).","Usa M×V = P×Y: inflación ≈ crecimiento del dinero − crecimiento del PIB real (con V estable)."]},
      debt:{k:"deficit debt crowding out borrowing government bonds", t:["Deficit spending ↑ demand for loanable funds → real interest rate ↑ → private investment ↓ (crowding out).","El gasto deficitario ↑ la demanda de fondos prestables → tasa real ↑ → inversión privada ↓ (desplazamiento)."]},
      growth5:{k:"growth productivity capital technology lras", t:["Growth comes from productivity: more capital per worker, better skills, better technology.","El crecimiento viene de la productividad: más capital por trabajador, mejores habilidades, mejor tecnología."]}
    }},
  "ap-m6": {
    must: [
      ["Current account = goods, services, income, transfers. Capital & financial account = buying assets. CA + CFA = 0.","Cuenta corriente = bienes, servicios, ingresos, transferencias. Cuenta de capital y financiera = compra de activos. CC + CCF = 0."],
      ["Foreigners want more of our goods, assets, or higher interest rates → demand for our currency ↑ → it APPRECIATES.","Los extranjeros quieren más bienes, activos o tasas más altas → demanda de nuestra moneda ↑ → se APRECIA."],
      ["Appreciation makes our exports MORE expensive abroad → exports ↓, imports ↑. Depreciation does the opposite.","La apreciación encarece nuestras exportaciones → exportaciones ↓, importaciones ↑. La depreciación hace lo contrario."],
      ["Higher real interest rates attract financial capital → the currency appreciates.","Tasas de interés reales más altas atraen capital financiero → la moneda se aprecia."],
      ["If one currency appreciates against another, the other one depreciates. Label the axes: price OF the currency.","Si una moneda se aprecia frente a otra, la otra se deprecia. Rotula los ejes: precio DE la moneda."]
    ],
    hint:["Who wants whose currency? Follow the money across the border.","¿Quién quiere la moneda de quién? Sigue el dinero a través de la frontera."],
    hints: {
      bop:{k:"balance of payments current account capital financial account surplus deficit", t:["Goods/services/income → current account. Buying stocks, bonds, factories abroad → financial account. They offset.","Bienes/servicios/ingresos → cuenta corriente. Comprar acciones, bonos o fábricas → cuenta financiera. Se compensan."]},
      fx:{k:"exchange rate appreciate depreciate currency dollar euro peso", t:["Appreciate = the currency buys MORE foreign currency. That makes our exports pricier for foreigners.","Apreciar = la moneda compra MÁS moneda extranjera. Eso encarece nuestras exportaciones para los extranjeros."]},
      fxshift:{k:"demand supply currency tastes income tourism shift", t:["More foreign demand for our goods, assets or travel → demand for our currency ↑ → appreciation.","Más demanda extranjera de nuestros bienes, activos o turismo → demanda de nuestra moneda ↑ → apreciación."]},
      flows:{k:"capital flows interest rate monetary policy net exports", t:["Our real rate ↑ → foreign capital flows in → our currency appreciates → net exports ↓.","Nuestra tasa real ↑ → entra capital extranjero → nuestra moneda se aprecia → exportaciones netas ↓."]}
    }},

  /* ===================================================== GOVERNMENT HONORS (Florida SS.912.CG) */
  "gov-u1": {
    must: [
      ["Locke = natural rights (life, liberty, property) + consent of the governed → the Declaration of Independence.","Locke = derechos naturales (vida, libertad, propiedad) + consentimiento de los gobernados → la Declaración de Independencia."],
      ["Montesquieu = separation of powers. Hobbes = people need a strong ruler to escape chaos. Rousseau = social contract.","Montesquieu = separación de poderes. Hobbes = se necesita un gobernante fuerte. Rousseau = contrato social."],
      ["English roots: Magna Carta (1215) = even the king follows the law · English Bill of Rights (1689) = limits on the monarch · Mayflower Compact (1620) = self-government.","Raíces inglesas: Carta Magna (1215) = el rey también obedece la ley · Declaración de Derechos inglesa (1689) = límites al monarca · Pacto del Mayflower (1620) = autogobierno."],
      ["Articles of Confederation were too weak: no power to tax, no national army, couldn't regulate trade. Shays' Rebellion proved it.","Los Artículos de la Confederación eran débiles: sin poder de cobrar impuestos, sin ejército nacional, sin regular el comercio. La Rebelión de Shays lo demostró."],
      ["Great Compromise = House by population + equal Senate. Three-Fifths Compromise = how enslaved people counted for representation.","Gran Compromiso = Cámara por población + Senado igual. Compromiso de las Tres Quintas Partes = cómo se contaba a los esclavizados."],
      ["Federalists (Federalist Papers: Hamilton, Madison, Jay) backed the Constitution; Anti-Federalists demanded a Bill of Rights.","Los federalistas (Hamilton, Madison, Jay) apoyaron la Constitución; los antifederalistas exigieron una Carta de Derechos."]
    ],
    hint:["Match the idea to its source: which thinker or document said it first?","Relaciona la idea con su fuente: ¿qué pensador o documento lo dijo primero?"],
    hints: {
      documents:{k:"magna carta mayflower english bill of rights declaration document", t:["Magna Carta = limits on the king · Mayflower = self-government · English Bill of Rights = rights + limits on the monarch.","Carta Magna = límites al rey · Mayflower = autogobierno · Declaración inglesa = derechos y límites al monarca."]},
      thinkers:{k:"locke montesquieu hobbes rousseau paine common sense philosopher leviathan", t:["Locke: natural rights · Montesquieu: separation of powers · Hobbes: strong ruler · Paine (Common Sense): independence now.","Locke: derechos naturales · Montesquieu: separación de poderes · Hobbes: gobernante fuerte · Paine: independencia ya."]},
      principles:{k:"articles of confederation shays compromise consent federalist faction republic", t:["Think about WHY the Founders chose it: a weak Articles government led to a stronger Constitution with compromises.","Piensa POR QUÉ lo eligieron: un gobierno débil bajo los Artículos llevó a una Constitución más fuerte con compromisos."]}
    }},
  "gov-u2": {
    must: [
      ["Article I = Legislative · II = Executive · III = Judicial · IV = the states · V = amending · VI = supremacy · VII = ratification.","Artículo I = Legislativo · II = Ejecutivo · III = Judicial · IV = los estados · V = enmiendas · VI = supremacía · VII = ratificación."],
      ["Federalism: enumerated powers (national) · reserved powers (states, 10th Amendment) · concurrent powers (both: tax, borrow, courts).","Federalismo: poderes enumerados (nacional) · reservados (estados, 10ª Enmienda) · concurrentes (ambos: impuestos, préstamos, tribunales)."],
      ["Necessary and Proper (Elastic) Clause = implied powers. Supremacy Clause = federal law beats state law.","Cláusula Necesaria y Apropiada (Elástica) = poderes implícitos. Cláusula de Supremacía = la ley federal prevalece."],
      ["Amending: proposed by 2/3 of both houses (the usual way), ratified by 3/4 of the states. 27 amendments; the first 10 = Bill of Rights.","Enmiendas: se proponen con 2/3 de ambas cámaras y se ratifican con 3/4 de los estados. 27 enmiendas; las 10 primeras = Carta de Derechos."],
      ["Full Faith and Credit (Article IV): states honor each other's records. Grants with strings = fiscal federalism.","Plena Fe y Crédito (Artículo IV): los estados respetan los registros de otros. Fondos con condiciones = federalismo fiscal."]
    ],
    hint:["Which level of government holds this power: national, state, or both?","¿Qué nivel de gobierno tiene este poder: nacional, estatal o ambos?"],
    hints: {
      powers:{k:"enumerated reserved concurrent implied tenth amendment power national state", t:["Listed for Congress = enumerated · left to states = reserved (10th) · shared = concurrent · stretched = implied.","Listado para el Congreso = enumerado · para los estados = reservado (10ª) · compartido = concurrente · implícito."]},
      structure:{k:"article full faith credit grant supremacy clause", t:["Remember the order of the Articles: I legislative, II executive, III judicial, IV states, V amending, VI supremacy.","Recuerda el orden: I legislativo, II ejecutivo, III judicial, IV estados, V enmiendas, VI supremacía."]},
      amending:{k:"amend amendment ratify bill of rights twenty-seven", t:["Propose: 2/3 of Congress. Ratify: 3/4 of the states. That's why amending is rare (27 times).","Proponer: 2/3 del Congreso. Ratificar: 3/4 de los estados. Por eso es raro (27 veces)."]}
    }},
  "gov-u3": {
    must: [
      ["House: 435 members, 2-year terms, starts revenue bills, impeaches. Senate: 100, 6-year terms, confirms appointments, ratifies treaties (2/3), holds the impeachment trial.","Cámara: 435 miembros, 2 años, inicia leyes de impuestos, acusa (impeachment). Senado: 100, 6 años, confirma nombramientos, ratifica tratados (2/3), juzga el juicio político."],
      ["Bill → committee (where most work happens) → floor vote → other chamber → president signs or vetoes. Override = 2/3 of both houses.","Proyecto → comité (donde se hace casi todo) → votación → otra cámara → el presidente firma o veta. Anular el veto = 2/3 de ambas cámaras."],
      ["President: 35+, natural-born citizen, 14 years' residency. Commander in chief, executive orders, appointments, veto, treaties.","Presidente: 35+, ciudadano por nacimiento, 14 años de residencia. Comandante en jefe, órdenes ejecutivas, nombramientos, veto, tratados."],
      ["Federal judges: appointed by the president, confirmed by the Senate, serve for life. Most cases reach the Supreme Court by writ of certiorari.","Jueces federales: nombrados por el presidente, confirmados por el Senado, de por vida. La mayoría de los casos llegan por writ of certiorari."],
      ["Marbury v. Madison (1803) = judicial review: courts can strike down laws that break the Constitution.","Marbury v. Madison (1803) = revisión judicial: los tribunales pueden anular leyes inconstitucionales."]
    ],
    hint:["Which branch does this, and which branch checks it?","¿Qué rama hace esto y qué rama la controla?"],
    hints: {
      legislative:{k:"congress house senate bill committee filibuster impeach veto override", t:["Money bills start in the House; the House impeaches, the Senate tries. Committees do the detailed work. Filibuster = Senate only.","Las leyes de dinero empiezan en la Cámara; la Cámara acusa y el Senado juzga. Los comités hacen el trabajo. Filibustero = solo Senado."]},
      executive:{k:"president cabinet executive order commander veto requirement", t:["The president carries out laws (executive orders, the Cabinet, the military); Congress checks with funding, war declarations and overrides.","El presidente ejecuta las leyes; el Congreso lo controla con fondos, declaraciones de guerra y anulación de vetos."]},
      judicial:{k:"court judge justice supreme certiorari marbury judicial review life", t:["Judges are appointed for life (independence). Judicial review comes from Marbury v. Madison.","Los jueces son vitalicios (independencia). La revisión judicial viene de Marbury v. Madison."]}
    }},
  "gov-u4": {
    must: [
      ["Citizenship: by birth (14th Amendment) or naturalization. Obligations (required): obey laws, pay taxes, jury duty, register for Selective Service. Responsibilities (voluntary): vote, stay informed, volunteer.","Ciudadanía: por nacimiento (14ª Enmienda) o naturalización. Obligaciones: obedecer leyes, pagar impuestos, servir de jurado, Servicio Selectivo. Responsabilidades: votar, informarse, ser voluntario."],
      ["Voting amendments: 15th (race) · 19th (women) · 24th (no poll taxes) · 26th (age 18).","Enmiendas del voto: 15ª (raza) · 19ª (mujeres) · 24ª (sin impuesto electoral) · 26ª (18 años)."],
      ["Florida uses CLOSED primaries: only voters registered with a party vote in that party's primary.","Florida usa primarias CERRADAS: solo votan los registrados en ese partido."],
      ["Electoral College: each state gets House seats + 2 senators. 270 of 538 wins.","Colegio Electoral: cada estado tiene sus representantes + 2 senadores. Se gana con 270 de 538."],
      ["Ways to participate: vote, contact officials, petition, join interest groups. PACs raise money for candidates; the press is a watchdog.","Formas de participar: votar, contactar funcionarios, peticiones, grupos de interés. Los PAC recaudan dinero; la prensa vigila."]
    ],
    hint:["Is it REQUIRED by law (obligation) or a good choice (responsibility)?","¿Es OBLIGATORIO por ley (obligación) o una buena decisión (responsabilidad)?"],
    hints: {
      citizenship:{k:"citizen naturalization obligation responsibility permanent resident fourteenth", t:["Obligation = required by law (taxes, jury duty). Responsibility = voluntary (voting). Born here or naturalized = citizen.","Obligación = exigida por ley. Responsabilidad = voluntaria (votar). Nacido aquí o naturalizado = ciudadano."]},
      elections:{k:"primary election electoral vote amendment closed florida", t:["Primary = picks a party's candidate (Florida: closed). General election = picks the winner. Electoral votes = House + 2.","Primaria = elige al candidato del partido (Florida: cerrada). Elección general = elige al ganador. Votos electorales = Cámara + 2."]},
      participation:{k:"participate interest group pac lobby media petition letter", t:["Match the action to the tool: letters and petitions reach officials; PACs fund candidates; the media watches government.","Relaciona la acción: cartas y peticiones llegan a funcionarios; los PAC financian; los medios vigilan."]}
    }},
  "gov-u5": {
    must: [
      ["1st Amendment = RAPPS: Religion, Assembly, Press, Petition, Speech.","1ª Enmienda = Religión, Reunión, Prensa, Petición, Expresión."],
      ["4th = no unreasonable searches (warrant + probable cause) · 5th = no self-incrimination, no double jeopardy, due process · 6th = speedy trial and a lawyer · 8th = no cruel and unusual punishment.","4ª = sin registros irrazonables (orden + causa probable) · 5ª = no autoincriminarse, no doble juicio, debido proceso · 6ª = juicio rápido y abogado · 8ª = sin castigos crueles."],
      ["Brown v. Board (1954) overturned Plessy (1896): school segregation is unconstitutional. Gideon = a free lawyer. Miranda = right to remain silent.","Brown v. Board (1954) anuló Plessy (1896): la segregación escolar es inconstitucional. Gideon = abogado gratis. Miranda = derecho a guardar silencio."],
      ["Tinker = student speech is protected unless disruptive. Hazelwood = schools may edit school newspapers. Bush v. Gore (2000) = ended the Florida recount.","Tinker = expresión estudiantil protegida si no interrumpe. Hazelwood = la escuela puede editar su periódico. Bush v. Gore (2000) = terminó el reconteo de Florida."],
      ["Parliamentary system: the legislature picks the prime minister. Presidential: voters elect the president separately. Unitary = central power · confederal = states hold power · federal = shared.","Parlamentario: el legislativo elige al primer ministro. Presidencial: el pueblo elige al presidente. Unitario = poder central · confederal = poder en los estados · federal = compartido."]
    ],
    hint:["Name the amendment or case first, then match what it protects.","Primero nombra la enmienda o el caso, luego relaciónalo con lo que protege."],
    hints: {
      rights:{k:"amendment search warrant fifth sixth eighth second speech religion", t:["RAPPS for the 1st; 4th = searches; 5th = 'plead the Fifth'; 6th = lawyer and speedy trial; 8th = punishment.","RAPPS para la 1ª; 4ª = registros; 5ª = no declarar; 6ª = abogado; 8ª = castigos."]},
      cases:{k:"v. plessy brown gideon miranda tinker hazelwood bush gore mapp court case", t:["Case → clause: Brown & Plessy = equal protection · Gideon = 6th · Miranda = 5th · Tinker & Hazelwood = 1st (students).","Caso → cláusula: Brown y Plessy = igual protección · Gideon = 6ª · Miranda = 5ª · Tinker y Hazelwood = 1ª."]},
      systems:{k:"parliamentary presidential unitary confederal federal monarchy diplomacy foreign policy", t:["Who picks the leader (voters or the legislature)? Where is power held (center, states, or shared)?","¿Quién elige al líder (votantes o legislatura)? ¿Dónde está el poder (centro, estados o compartido)?"]}
    }},
  "gov-u6": {
    must: [
      ["Scenarios hide a real concept. Strip the story: which document, principle, power or right is it really describing?","Los escenarios esconden un concepto real. Quita la historia: ¿qué documento, principio, poder o derecho describe?"],
      ["Leader forced to follow the law = rule of law (Magna Carta). People choose their leaders = consent of the governed.","Líder obligado a obedecer la ley = estado de derecho (Carta Magna). El pueblo elige = consentimiento de los gobernados."],
      ["One branch stops another = checks and balances. Power split between island and villages = federalism.","Una rama frena a otra = pesos y contrapesos. Poder dividido entre la isla y los pueblos = federalismo."],
      ["A right the government can't take away = unalienable (natural) right. A search without a warrant = 4th Amendment problem.","Un derecho que el gobierno no puede quitar = inalienable. Un registro sin orden = problema de la 4ª Enmienda."]
    ],
    hint:["Ignore the island details. What real government idea does this story stand for?","Ignora los detalles de la isla. ¿Qué idea real de gobierno representa esta historia?"],
    hints: {}
  },

  /* ===================================================== AP U.S. GOVERNMENT */
  "apg-u1": {
    must: [
      ["Models of democracy: participatory (broad participation) · pluralist (groups compete) · elite (a wealthy, educated few dominate).","Modelos de democracia: participativa · pluralista (compiten grupos) · elitista (domina una minoría)."],
      ["Federalist 10 (Madison): a large republic controls factions. Brutus No. 1: a big national government will overpower the states.","Federalista 10 (Madison): una república grande controla las facciones. Brutus 1: un gobierno nacional grande dominará a los estados."],
      ["Federalist 51: 'ambition must counteract ambition' (separation of powers, checks and balances). Federalist 39: the Constitution is partly national, partly federal.","Federalista 51: 'la ambición debe contrarrestar la ambición'. Federalista 39: la Constitución es en parte nacional y en parte federal."],
      ["McCulloch v. Maryland (1819): Necessary and Proper + Supremacy, so states can't tax the national bank. U.S. v. Lopez (1995): the Commerce Clause has limits.","McCulloch v. Maryland (1819): Necesaria y Apropiada + Supremacía. U.S. v. Lopez (1995): la Cláusula de Comercio tiene límites."],
      ["Federalism money: categorical grants (strings attached) · block grants (flexible) · unfunded mandates (orders without money).","Dinero del federalismo: subsidios categóricos (con condiciones) · en bloque (flexibles) · mandatos sin fondos."]
    ],
    hint:["Which founding document or case is behind this idea?","¿Qué documento fundacional o caso está detrás de esta idea?"],
    hints: {
      ideals:{k:"democracy participatory pluralist elite natural rights consent social contract declaration", t:["Many people involved = participatory; groups compete = pluralist; a few rich/educated = elite.","Mucha gente = participativa; grupos compiten = pluralista; pocos ricos/educados = elitista."]},
      framing:{k:"articles of confederation constitution compromise convention shays", t:["Weak Articles → Constitutional Convention → compromises (Great, Three-Fifths, Electoral College).","Artículos débiles → Convención → compromisos (Gran Compromiso, Tres Quintos, Colegio Electoral)."]},
      fedpapers:{k:"federalist brutus anti-federalist faction 10 51 70 78", t:["Fed 10 = factions & large republic · Fed 51 = checks and balances · Brutus 1 = fear of a big national government.","Fed 10 = facciones · Fed 51 = pesos y contrapesos · Brutus 1 = temor a un gobierno nacional grande."]},
      federalism:{k:"federalism mcculloch lopez grant mandate commerce tenth", t:["McCulloch = more national power; Lopez = limits on it. Grants with strings = categorical; flexible = block.","McCulloch = más poder nacional; Lopez = límites. Con condiciones = categórico; flexible = en bloque."]}
    }},
  "apg-u2": {
    must: [
      ["House: Rules Committee, revenue bills, impeachment. Senate: filibuster (cloture needs 60), confirmations, treaties.","Cámara: Comité de Reglas, impuestos, impeachment. Senado: filibustero (60 para cloture), confirmaciones, tratados."],
      ["Federalist 70 (Hamilton): one energetic executive. Formal powers: veto, commander in chief, treaties. Informal: executive orders, signing statements, bully pulpit.","Federalista 70: un ejecutivo enérgico. Poderes formales: veto, comandante, tratados. Informales: órdenes ejecutivas, declaraciones al firmar, 'púlpito'."],
      ["Federalist 78: the courts are the 'least dangerous' branch; life tenure protects independence. Marbury v. Madison = judicial review.","Federalista 78: los tribunales son la rama 'menos peligrosa'; la permanencia vitalicia protege su independencia. Marbury = revisión judicial."],
      ["Baker v. Carr (1962): redistricting can be challenged ('one person, one vote'). Shaw v. Reno (1993): race-based districts face strict scrutiny.","Baker v. Carr (1962): la redistribución puede impugnarse ('una persona, un voto'). Shaw v. Reno (1993): distritos por raza = escrutinio estricto."],
      ["The bureaucracy writes rules (discretionary authority); Congress checks it with oversight hearings and the power of the purse.","La burocracia crea reglas; el Congreso la controla con audiencias de supervisión y el presupuesto."]
    ],
    hint:["Formal power (written in the Constitution) or informal power (grown by practice)?","¿Poder formal (en la Constitución) o informal (por costumbre)?"],
    hints: {
      congress:{k:"congress house senate filibuster cloture committee rules redistricting gerrymander", t:["Senate-only: filibuster, confirmations, treaties. House-only: Rules Committee, revenue bills, impeachment.","Solo Senado: filibustero, confirmaciones, tratados. Solo Cámara: Reglas, impuestos, impeachment."]},
      president:{k:"president executive order veto signing statement bully pulpit federalist 70", t:["Is it in Article II (formal) or a practice presidents built (informal: executive orders, signing statements)?","¿Está en el Artículo II (formal) o es una práctica (informal: órdenes ejecutivas)?"]},
      courts:{k:"court judicial review marbury activism restraint precedent stare decisis federalist 78", t:["Marbury = judicial review. Following precedent = stare decisis. Activism vs. restraint = how far judges go.","Marbury = revisión judicial. Seguir precedentes = stare decisis. Activismo vs. moderación."]},
      bureau:{k:"bureaucracy agency regulation discretionary oversight", t:["Agencies make detailed rules; Congress checks them with oversight hearings and funding.","Las agencias crean reglas detalladas; el Congreso las controla con audiencias y fondos."]}
    }},
  "apg-u3": {
    must: [
      ["Selective incorporation: the 14th Amendment's Due Process Clause applies the Bill of Rights to the states. McDonald v. Chicago (2010) = the 2nd Amendment.","Incorporación selectiva: la cláusula de debido proceso de la 14ª aplica la Carta de Derechos a los estados. McDonald v. Chicago (2010) = la 2ª Enmienda."],
      ["Religion: Engel v. Vitale (1962) = no school-sponsored prayer (Establishment). Wisconsin v. Yoder (1972) = Amish may leave school after 8th grade (Free Exercise).","Religión: Engel v. Vitale (1962) = sin oración oficial en escuelas. Wisconsin v. Yoder (1972) = los amish pueden dejar la escuela tras 8º grado."],
      ["Speech: Tinker (1969) = symbolic student speech protected · Schenck (1919) = 'clear and present danger' · NYT v. U.S. (1971) = no prior restraint.","Expresión: Tinker (1969) = protegida · Schenck (1919) = 'peligro claro y presente' · NYT v. U.S. (1971) = sin censura previa."],
      ["Gideon v. Wainwright (1963) = a lawyer for state defendants who can't afford one (6th Amendment).","Gideon v. Wainwright (1963) = abogado para quien no puede pagarlo (6ª Enmienda)."],
      ["Civil rights: Brown v. Board (1954) = equal protection ends school segregation. MLK's Letter from Birmingham Jail defends civil disobedience against unjust laws.","Derechos civiles: Brown v. Board (1954) = igual protección. La Carta desde la cárcel de Birmingham defiende la desobediencia civil."]
    ],
    hint:["Liberty (protection FROM government) or civil right (equal treatment BY government)?","¿Libertad civil (protección FRENTE al gobierno) o derecho civil (trato igual POR el gobierno)?"],
    hints: {
      incorp:{k:"incorporation fourteenth due process mcdonald states bill of rights", t:["The 14th Amendment's Due Process Clause is the bridge that applies rights to the states, one right at a time.","La cláusula de debido proceso de la 14ª es el puente que aplica los derechos a los estados, uno por uno."]},
      religion:{k:"religion establishment free exercise prayer engel yoder", t:["Government promoting religion = Establishment (Engel). Government blocking religious practice = Free Exercise (Yoder).","Gobierno promueve religión = Establecimiento (Engel). Gobierno bloquea práctica = Libre ejercicio (Yoder)."]},
      speech:{k:"speech press tinker schenck prior restraint new york times symbolic", t:["Symbolic speech = Tinker. Danger to the nation = Schenck. Blocking a publication in advance = prior restraint (NYT).","Expresión simbólica = Tinker. Peligro = Schenck. Bloquear antes de publicar = censura previa (NYT)."]},
      accused:{k:"accused gideon lawyer miranda search due process privacy trial", t:["Right to a lawyer = Gideon (6th). Silent/warnings = Miranda (5th). Searches = 4th.","Derecho a abogado = Gideon (6ª). Silencio = Miranda (5ª). Registros = 4ª."]},
      civilrights:{k:"civil rights brown equal protection birmingham title ix voting rights act", t:["Equal protection (14th) is the civil-rights clause: Brown ended 'separate but equal'. Laws: Civil Rights Act 1964, Voting Rights Act 1965, Title IX 1972.","La igual protección (14ª) es la cláusula de derechos civiles: Brown terminó 'separados pero iguales'."]}
    }},
  "apg-u4": {
    must: [
      ["Political socialization: family (strongest early), schools, peers, media, religion, big generational events.","Socialización política: familia (la más fuerte al inicio), escuela, amigos, medios, religión, eventos generacionales."],
      ["Good polls: a random sample, large enough, neutral wording. A bigger sample → a smaller margin of error.","Buenas encuestas: muestra aleatoria y grande, preguntas neutrales. Muestra más grande → menor margen de error."],
      ["Liberal: more government in the economy, more social freedom. Conservative: less economic regulation, more traditional values. Libertarian: less government in both.","Liberal: más gobierno en la economía. Conservador: menos regulación, valores tradicionales. Libertario: menos gobierno en todo."],
      ["Keynesian = government spending to boost demand · supply-side = cut taxes and regulation · monetarist = steady money growth.","Keynesiano = gasto público · oferta = bajar impuestos y regulación · monetarista = crecimiento estable del dinero."],
      ["Adam Smith's Wealth of Nations: free markets and the 'invisible hand', with a limited government role in the economy.","La riqueza de las naciones (Adam Smith): libre mercado y la 'mano invisible', con un rol limitado del gobierno."]
    ],
    hint:["Is the question about where beliefs come FROM, how we MEASURE them, or which ideology fits?","¿La pregunta es sobre de DÓNDE vienen las creencias, cómo se MIDEN o qué ideología encaja?"],
    hints: {
      values:{k:"socialization family values individualism equality generation", t:["Family shapes early beliefs most; big events (war, 9/11, recession) shape a whole generation.","La familia forma las primeras creencias; los grandes eventos forman a toda una generación."]},
      polling:{k:"poll sample random margin of error wording exit", t:["Check the sample (random? big enough?) and the wording (neutral?). Bigger sample = smaller margin of error.","Revisa la muestra (¿aleatoria? ¿grande?) y la redacción (¿neutral?)."]},
      ideology:{k:"liberal conservative libertarian ideology", t:["Economy: liberals want more government, conservatives less. Libertarians want less government everywhere.","Economía: liberales quieren más gobierno, conservadores menos. Libertarios: menos en todo."]},
      econpol:{k:"keynesian supply-side monetarist economic policy smith market", t:["Spend to boost demand = Keynesian. Cut taxes to boost supply = supply-side. Control money = monetarist.","Gastar para la demanda = keynesiano. Bajar impuestos = oferta. Controlar el dinero = monetarista."]}
    }},
  "apg-u5": {
    must: [
      ["Voting models: rational choice (self-interest) · retrospective (judge past performance) · prospective (predict the future) · party-line.","Modelos de voto: elección racional · retrospectivo (pasado) · prospectivo (futuro) · por partido."],
      ["Turnout is higher in presidential years and among older, wealthier, more-educated citizens.","La participación es mayor en años presidenciales y entre personas mayores, con más ingresos y educación."],
      ["Parties mobilize voters and nominate candidates. Winner-take-all, single-member districts make third parties hard to sustain.","Los partidos movilizan y nominan. El sistema de 'el ganador se lleva todo' dificulta a los terceros partidos."],
      ["Citizens United v. FEC (2010): independent political spending by corporations and unions is protected speech → super PACs.","Citizens United v. FEC (2010): el gasto político independiente es expresión protegida → super PAC."],
      ["Interest groups lobby, file amicus briefs and face the free-rider problem. Media roles: gatekeeper, scorekeeper (horse race), watchdog.","Los grupos de interés hacen lobby y enfrentan el problema del 'polizón'. Medios: guardián, marcador (carrera), vigilante."]
    ],
    hint:["Who is acting: voters, parties, interest groups, or the media? What are they trying to do?","¿Quién actúa: votantes, partidos, grupos o medios? ¿Qué intentan lograr?"],
    hints: {
      voting:{k:"vote voter turnout rational retrospective prospective registration", t:["Looking back at results = retrospective; looking ahead = prospective; 'what's best for me' = rational choice.","Mirar atrás = retrospectivo; mirar adelante = prospectivo; 'lo mejor para mí' = elección racional."]},
      parties:{k:"party parties third realignment platform nominate", t:["Parties link people to government. Third parties rarely win because of winner-take-all rules, but their ideas get adopted.","Los partidos conectan al pueblo con el gobierno. Los terceros rara vez ganan, pero sus ideas se adoptan."]},
      groups:{k:"interest group lobby amicus free rider iron triangle", t:["Interest groups influence policy (lobbying, amicus briefs) without running candidates. Free riders get benefits without joining.","Los grupos influyen sin postular candidatos. El 'polizón' recibe beneficios sin unirse."]},
      elections:{k:"election campaign money pac super citizens united primary electoral", t:["Citizens United (2010) opened independent spending → super PACs can't coordinate with campaigns.","Citizens United (2010) abrió el gasto independiente → los super PAC no pueden coordinar con campañas."]},
      media:{k:"media news press gatekeeper watchdog horse race", t:["Gatekeeper = decides what's news; scorekeeper = who's winning; watchdog = exposes wrongdoing.","Guardián = decide qué es noticia; marcador = quién gana; vigilante = expone abusos."]}
    }},

  /* ===================================================== ECONOMICS HONORS (Florida SS.912.E / SS.912.FL) */
  "eh-u1": {
    must: [
      ["Scarcity forces choices; every choice has an opportunity cost (the next-best alternative given up).","La escasez obliga a elegir; toda elección tiene un costo de oportunidad (la mejor alternativa sacrificada)."],
      ["Law of demand: price ↑ → quantity demanded ↓. A price change moves ALONG the curve; anything else SHIFTS it (income, tastes, number of buyers, expectations, related goods).","Ley de la demanda: precio ↑ → cantidad demandada ↓. Un cambio de precio es un movimiento A LO LARGO; lo demás DESPLAZA la curva."],
      ["Price ceiling (below equilibrium, like rent control) → shortage. Price floor (above, like minimum wage) → surplus.","Precio máximo (debajo del equilibrio, como el control de alquileres) → escasez. Precio mínimo (arriba, como el salario mínimo) → excedente."],
      ["Economic systems: traditional, command, market, mixed. The U.S. is a mixed market economy.","Sistemas: tradicional, de mando, de mercado, mixto. EE. UU. es una economía de mercado mixta."],
      ["Market structures, from most to least competition: perfect competition → monopolistic competition → oligopoly (few big firms) → monopoly (one seller).","Estructuras de mercado, de más a menos competencia: competencia perfecta → monopolística → oligopolio → monopolio."]
    ],
    hint:["Draw supply and demand. Which curve moves, and which way?","Dibuja oferta y demanda. ¿Qué curva se mueve y hacia dónde?"],
    hints: {
      systems:{k:"system command market traditional mixed circular flow", t:["Who answers What, How and For Whom? Government = command; individuals = market; custom = traditional; blend = mixed (U.S.).","¿Quién responde qué, cómo y para quién? Gobierno = mando; individuos = mercado; costumbre = tradicional; mezcla = mixto."]},
      markets:{k:"demand supply price equilibrium shortage surplus ceiling floor shift", t:["Price change = move along. Other factor = shift. Ceiling below equilibrium = shortage; floor above = surplus.","Cambio de precio = movimiento. Otro factor = desplazamiento. Máximo debajo = escasez; mínimo arriba = excedente."]},
      roles:{k:"household firm government entrepreneur business competition monopoly oligopoly", t:["Households supply resources and buy goods; firms produce; government provides public goods and regulates; entrepreneurs take the risk.","Los hogares ofrecen recursos y compran; las empresas producen; el gobierno da bienes públicos y regula; el emprendedor asume riesgos."]}
    }},
  "eh-u2": {
    must: [
      ["GDP = the value of all FINAL goods and services produced in a country in a year. Real GDP takes out inflation.","PIB = valor de todos los bienes y servicios FINALES producidos en un país en un año. El PIB real quita la inflación."],
      ["Inflation = rising general price level (measured by the CPI). Unemployment types: frictional, structural, seasonal, cyclical.","Inflación = aumento general de precios (IPC). Desempleo: friccional, estructural, estacional, cíclico."],
      ["Business cycle: expansion → peak → contraction → trough. A recession is a period of falling real GDP.","Ciclo económico: expansión → pico → contracción → valle. Una recesión es un período de caída del PIB real."],
      ["Fiscal policy = Congress and the President (taxes and spending). Monetary policy = the Federal Reserve (money supply and interest rates).","Política fiscal = Congreso y Presidente (impuestos y gasto). Política monetaria = la Reserva Federal (dinero y tasas)."],
      ["Fight a recession: cut taxes, raise spending, or the Fed lowers rates. Fight inflation: the opposite.","Contra la recesión: bajar impuestos, subir el gasto o la Fed baja tasas. Contra la inflación: lo contrario."]
    ],
    hint:["Who is acting: Congress (fiscal) or the Fed (monetary)? Are they speeding up or slowing down the economy?","¿Quién actúa: el Congreso (fiscal) o la Fed (monetaria)? ¿Aceleran o frenan la economía?"],
    hints: {
      measure:{k:"gdp cpi inflation measure real nominal index", t:["GDP = final goods made inside the country this year. CPI tracks a basket of goods. Real = adjusted for inflation.","PIB = bienes finales hechos en el país este año. El IPC sigue una canasta. Real = ajustado por inflación."]},
      cycles:{k:"cycle recession unemployment expansion peak trough frictional structural seasonal cyclical", t:["Name the phase (expansion, peak, contraction, trough) or the unemployment type (frictional, structural, seasonal, cyclical).","Nombra la fase (expansión, pico, contracción, valle) o el tipo de desempleo."]},
      policy:{k:"fiscal monetary federal reserve fed interest tax spending policy", t:["Fiscal = taxes and spending (Congress). Monetary = interest rates and money supply (the Fed).","Fiscal = impuestos y gasto (Congreso). Monetaria = tasas y oferta de dinero (la Fed)."]}
    }},
  "eh-u3": {
    must: [
      ["Comparative advantage: specialize in what you give up the LEAST to make (lowest opportunity cost), then trade.","Ventaja comparativa: especialízate en lo que te cuesta MENOS producir (menor costo de oportunidad) y comercia."],
      ["Trade barriers: tariff (tax on imports) · quota (limit on quantity) · embargo (total ban). Agreements like USMCA and the WTO lower barriers.","Barreras: arancel (impuesto a importaciones) · cuota (límite) · embargo (prohibición). Acuerdos como el T-MEC y la OMC las reducen."],
      ["Strong (appreciating) dollar: imports cheaper for Americans, U.S. exports pricier abroad, fewer foreign tourists in Florida.","Dólar fuerte: importaciones más baratas, exportaciones más caras, menos turistas extranjeros en Florida."],
      ["Balance of trade = exports − imports. A trade deficit means importing more than exporting.","Balanza comercial = exportaciones − importaciones. Déficit comercial = se importa más de lo que se exporta."],
      ["Florida's ports (like PortMiami and JAXPORT) connect the state to global trade, especially with Latin America.","Los puertos de Florida (como PortMiami y JAXPORT) la conectan con el comercio global, sobre todo con América Latina."]
    ],
    hint:["Who gains and who loses from this trade policy: consumers, producers, or workers?","¿Quién gana y quién pierde con esta política: consumidores, productores o trabajadores?"],
    hints: {
      tradeb:{k:"trade comparative absolute advantage specialize export import", t:["Find each country's opportunity cost; the lower one has the comparative advantage and should specialize.","Encuentra el costo de oportunidad de cada país; el menor tiene la ventaja comparativa."]},
      fx:{k:"exchange rate dollar strong weak currency tourism florida", t:["Strong dollar → imports cheaper, exports and Florida vacations pricier for foreigners. Weak dollar → the reverse.","Dólar fuerte → importaciones baratas; exportaciones y vacaciones en Florida más caras. Dólar débil → al revés."]},
      barriers:{k:"tariff quota embargo protectionism free trade usmca wto agreement", t:["Tariff = tax · quota = limit · embargo = ban. Protectionism shields home industries but raises consumer prices.","Arancel = impuesto · cuota = límite · embargo = prohibición. El proteccionismo protege industrias pero sube precios."]}
    }},
  "eh-u4": {
    must: [
      ["Gross pay − taxes and deductions (federal income tax, Social Security, Medicare) = net (take-home) pay. Florida has no state income tax.","Salario bruto − impuestos y deducciones (impuesto federal, Seguro Social, Medicare) = salario neto. Florida no tiene impuesto estatal sobre la renta."],
      ["Budget: needs before wants; try 50/30/20; build an emergency fund of 3–6 months of expenses.","Presupuesto: necesidades antes que deseos; prueba 50/30/20; ahorra un fondo de emergencia de 3–6 meses."],
      ["Credit: APR = the yearly cost of borrowing. Pay on time and keep balances low to build your credit score. Secured loans are backed by collateral.","Crédito: la TAE es el costo anual de pedir prestado. Paga a tiempo y mantén saldos bajos. Los préstamos garantizados tienen colateral."],
      ["Saving: compound interest earns interest on interest, so start early. Inflation shrinks buying power: real rate = nominal rate − inflation.","Ahorro: el interés compuesto gana interés sobre interés; empieza temprano. Tasa real = tasa nominal − inflación."],
      ["Investing: more risk = higher possible return. Diversify. Stocks = ownership; bonds = loans to a company or government.","Inversión: más riesgo = mayor rendimiento posible. Diversifica. Acciones = propiedad; bonos = préstamos."],
      ["Watch money biases: present bias (now beats later), herd mentality (following the crowd), anchoring (the first number sticks).","Cuidado con los sesgos: presente (ahora vence a después), mentalidad de rebaño, anclaje (el primer número se queda)."]
    ],
    hint:["Think like a smart consumer: what costs less over time, and what protects you from risk?","Piensa como consumidor inteligente: ¿qué cuesta menos con el tiempo y qué te protege del riesgo?"],
    hints: {
      income:{k:"income paycheck gross net tax budget deduction wage career", t:["Net = gross − taxes and deductions. A budget lists income first, then needs, then wants and savings.","Neto = bruto − impuestos y deducciones. Un presupuesto empieza con ingresos, luego necesidades, deseos y ahorro."]},
      credit:{k:"credit apr loan debt score interest card secured collateral", t:["Compare APR, not the monthly payment. Late payments and high balances hurt your score.","Compara la TAE, no el pago mensual. Los pagos tardíos y saldos altos bajan tu puntaje."]},
      saving:{k:"saving save compound interest insurance emergency invest risk diversify stock bond", t:["Compound interest rewards starting early. Insurance shifts risk to the insurer for a premium. Diversify investments.","El interés compuesto premia empezar temprano. El seguro traslada el riesgo por una prima. Diversifica."]}
    }}
  }
};
