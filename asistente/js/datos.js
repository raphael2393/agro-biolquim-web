/* Datos de referencia: cultivos, modos de acción FRAC/IRAC y productos (tomados del sitio web). */
export const MOA = {
  'FRAC 1':'Benzimidazoles','FRAC 2':'Dicarboximidas','FRAC 3':'Triazoles (DMI)','FRAC 4':'Fenilamidas','FRAC 7':'Carboxamidas (SDHI)','FRAC 9':'Anilinopirimidinas','FRAC 11':'Estrobilurinas (QoI)','FRAC 12':'Fenilpirroles','FRAC 24':'Hexopiranosil antibiótico','FRAC 25':'Glucopiranosil antibiótico','FRAC 27':'Cianoacetamida-oximas','FRAC 28':'Carbamatos','FRAC 40':'Amidas del ácido carboxílico (CAA)','FRAC 41':'Tetraciclinas','FRAC P07':'Fosfonatos',
  'FRAC M01':'Cobre (multisitio)','FRAC M02':'Azufre (multisitio)','FRAC M03':'Ditiocarbamatos (multisitio)','FRAC M05':'Cloronitrilos (multisitio)',
  'IRAC 1A':'Carbamatos','IRAC 1B':'Organofosforados','IRAC 3A':'Piretroides','IRAC 4A':'Neonicotinoides','IRAC 5':'Espinosinas','IRAC 6':'Avermectinas','IRAC 9B':'Piridin azometinas','IRAC 10A':'Hexitiazox / clofentezina','IRAC 10B':'Etoxazol','IRAC 13':'Pirroles','IRAC 15':'Benzoilureas','IRAC 16':'Buprofezin','IRAC 21A':'Acaricidas METI','IRAC 23':'Ácidos tetrónicos y tetrámicos','IRAC 28':'Diamidas','IRAC 29':'Flonicamid','IRAC 30':'Isoxazolinas (meta-diamidas)',
  'INDUCTOR':'Inductor de resistencia','FISICO':'Acción física'
};
export const MOLS = [
  ['Fungicidas',[['Azoxistrobina',['FRAC 11']],['Piraclostrobina',['FRAC 11']],['Trifloxistrobina',['FRAC 11']],['Difenoconazol',['FRAC 3']],['Tebuconazol',['FRAC 3']],['Propiconazol',['FRAC 3']],['Epoxiconazol',['FRAC 3']],['Boscalid',['FRAC 7']],['Fluopyram',['FRAC 7']],['Metalaxil',['FRAC 4']],['Cimoxanil',['FRAC 27']],['Dimetomorf',['FRAC 40']],['Mandipropamid',['FRAC 40']],['Propamocarb',['FRAC 28']],['Fosetil aluminio',['FRAC P07']],['Carbendazim',['FRAC 1']],['Iprodione',['FRAC 2']],['Pirimetanil',['FRAC 9']],['Ciprodinil',['FRAC 9']],['Fludioxonil',['FRAC 12']],['Mancozeb',['FRAC M03']],['Clorotalonil',['FRAC M05']],['Oxicloruro / hidróxido de cobre',['FRAC M01']],['Azufre',['FRAC M02']]]],
  ['Bactericidas',[['Kasugamicina',['FRAC 24']],['Estreptomicina',['FRAC 25']],['Oxitetraciclina',['FRAC 41']]]],
  ['Insecticidas y acaricidas',[['Abamectina',['IRAC 6']],['Benzoato de emamectina',['IRAC 6']],['Lufenurón',['IRAC 15']],['Clorantraniliprol',['IRAC 28']],['Ciantraniliprol',['IRAC 28']],['Spinetoram / spinosad',['IRAC 5']],['Imidacloprid',['IRAC 4A']],['Tiametoxam',['IRAC 4A']],['Acetamiprid',['IRAC 4A']],['Lambda-cihalotrina',['IRAC 3A']],['Cipermetrina',['IRAC 3A']],['Bifentrina',['IRAC 3A']],['Clorpirifos',['IRAC 1B']],['Profenofos',['IRAC 1B']],['Metomil',['IRAC 1A']],['Clorfenapir',['IRAC 13']],['Fenpiroximato',['IRAC 21A']],['Spirotetramat',['IRAC 23']],['Spirodiclofen',['IRAC 23']],['Hexitiazox',['IRAC 10A']],['Etoxazol',['IRAC 10B']],['Buprofezin',['IRAC 16']],['Pimetrozina',['IRAC 9B']],['Flonicamid',['IRAC 29']],['Isocicloseram',['IRAC 30']]]]
];
export const PROD_MOA = {
  'pyrazol-pro':{g:['FRAC 11','FRAC 3'], ai:'Piraclostrobina + epoxiconazol', probs:['hongos'], modes:['prev','cur','err'], how:'Sistémico, preventivo y curativo'},
  'sulfok-plus':{g:['FRAC M02'], ai:'Azufre + potasio + sílice', probs:['hongos','bacterias'], modes:['prev','err'], how:'Contacto, multisitio'},
  'bakteryn-cu':{g:['FRAC 24','FRAC M01'], ai:'Kasugamicina + oxicloruro de cobre', probs:['bacterias','hongos'], modes:['prev','cur','err'], how:'Sistémico + contacto'},
  'vital-protec':{g:['INDUCTOR'], ai:'Ácido salicílico, jasmonatos, quitinas', probs:['hongos','bacterias'], modes:['prev','cur','err'], how:'Activa las defensas de la planta'},
  'tierra-diatomeas':{g:['FISICO'], ai:'Sílice amorfa', probs:['insectos','acaros','hongos'], modes:['prev','err'], how:'Acción física, no genera resistencia'},
  'luffy':{g:['FRAC 11','FRAC 3'], ai:'Azoxistrobina + tebuconazol', probs:['hongos'], modes:['prev','cur','err'], how:'Sistémico, preventivo y curativo'},
  'rafaga':{g:['IRAC 15','IRAC 6'], ai:'Lufenurón + benzoato de emamectina', probs:['insectos'], modes:['cur','err'], how:'Ingestión, larvicida'},
  'lorfos':{g:['IRAC 6','IRAC 15'], ai:'Benzoato de emamectina + lufenurón', probs:['insectos'], modes:['cur','err'], how:'Ingestión y contacto, larvicida'},
  'incipio':{g:['IRAC 30'], ai:'Isocicloseram', probs:['insectos','acaros'], modes:['prev','cur','err'], how:'Contacto e ingestión'},
  'jelfer':{g:['IRAC 21A'], ai:'Fenpiroximato', probs:['acaros'], modes:['cur','err'], how:'Contacto, efecto de choque'}
};

export const NOMBRES={"vitalhumic-k3":"VitalHumic K-3","humiroot":"Humiroot","total-green":"Total-Green","titan-fruit":"Titan Fruit","stimulate-b9":"Stimulate B9","vital-protec":"Vital Protec","sulfok-plus":"SulfoK Plus","pyrazol-pro":"Pyrazol Pro","tierra-diatomeas":"Tierra de Diatomeas","greenpega":"Greenpegá","luffy":"Luffy","rafaga":"Ráfaga","citogrower":"Citogrower","frutaliv":"Frutaliv","botamisol":"Botamisol","bades-amino-45":"Bade's Amino 45","estimul-mix":"Estimul Mix","alga-800":"Alga 800","proroot":"Proroot","jelfer":"Jelfer","bakteryn-cu":"Bakteryn-Cu","incipio":"Incipio","lorfos":"Lorfos"};

export const LOW_RISK = (g) => /M0|INDUCTOR|FISICO/.test(g);

/* Moléculas con acción acaricida (para filtrar las opciones del mercado). */
export const ACARICIDAS = ['Abamectina', 'Fenpiroximato', 'Spirodiclofen', 'Hexitiazox', 'Etoxazol', 'Clorfenapir', 'Spirotetramat', 'Azufre'];

/* Frecuencias que puede indicar el técnico. */
export const FRECUENCIAS = {
  semanal: { t: 'Semanal', dias: 7 },
  quincenal: { t: 'Quincenal', dias: 15 },
  mensual: { t: 'Mensual', dias: 30 },
  personalizada: { t: 'Otro intervalo', dias: null },
};

export const TIPOS = {
  proteccion: 'Protección (fungicida, insecticida, bactericida)',
  nutricion: 'Nutrición foliar / bioestimulante',
  suelo: 'Suelo y raíz (drench)',
  otro: 'Otra labor',
};

export const PROBLEMAS = { hongos: 'Hongos', bacterias: 'Bacterias', insectos: 'Insectos y larvas', acaros: 'Ácaros', otro: 'Otro / preventivo general' };

/* Frecuencia sugerida por cultivo (orientativa; la decide el técnico).
   p = protección, n = nutrición y suelo. */
export const CULTIVOS = {
  'Tomate de mesa': { p: 'semanal', n: 'semanal' },
  'Papa': { p: 'semanal', n: 'quincenal' },
  'Pimiento y ají': { p: 'semanal', n: 'semanal' },
  'Tomate de árbol': { p: 'quincenal', n: 'quincenal' },
  'Cebolla': { p: 'quincenal', n: 'quincenal' },
  'Brócoli y coles': { p: 'semanal', n: 'quincenal' },
  'Lechuga y hortalizas de hoja': { p: 'semanal', n: 'quincenal' },
  'Fréjol, arveja y haba': { p: 'quincenal', n: 'quincenal' },
  'Maíz': { p: 'quincenal', n: 'mensual' },
  'Aguacate': { p: 'quincenal', n: 'mensual' },
  'Mora y fresa': { p: 'semanal', n: 'quincenal' },
  'Cítricos': { p: 'quincenal', n: 'mensual' },
  'Uvilla': { p: 'semanal', n: 'quincenal' },
  'Rosas y flores': { p: 'semanal', n: 'semanal' },
  'Café': { p: 'mensual', n: 'mensual' },
  'Cacao': { p: 'mensual', n: 'mensual' },
  'Banano y plátano': { p: 'quincenal', n: 'mensual' },
  'Pastos': { p: 'mensual', n: 'mensual' },
  'Otro cultivo': { p: 'quincenal', n: 'quincenal' },
};
