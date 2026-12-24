export type StagePlace = {
  name: string;
  coordinates: { latitude: number; longitude: number; sourceUrl: string };
  elevation: { meters: number; sourceUrl: string };
  photo: { file: string; sourceUrl: string; credit: string; license: 'CC BY 2.0' | 'CC BY-SA 4.0' };
  panorama: { slug: string; coverage: 'place' | 'area' };
};

const MINCETUR_COORDINATES =
  'https://transparencia.mincetur.gob.pe/documentos/newweb/portals/0/transparencia/pmi/Anexo_4-CPS-CB-ZonaDesarrolloTuristico-14102025.pdf#page=8';

const places = {
  chinancocha: {
    name: 'Laguna Chinancocha',
    coordinates: {
      latitude: -9.075358238,
      longitude: -77.64601412,
      sourceUrl: MINCETUR_COORDINATES,
    },
    elevation: {
      meters: 3820,
      sourceUrl:
        'https://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha=566',
    },
    photo: {
      file: 'stage-chinancocha.webp',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Laguna_Chinancocha.jpg',
      credit: 'MariCOAP',
      license: 'CC BY-SA 4.0',
    },
    panorama: { slug: 'late-afternoon-at-laguna-llanganuco-peru', coverage: 'area' },
  },
  orconcocha: {
    name: 'Laguna Orconcocha',
    coordinates: {
      latitude: -9.0609,
      longitude: -77.6282,
      sourceUrl: 'https://mapcarta.com/es/W30357663',
    },
    elevation: {
      meters: 3855,
      sourceUrl:
        'https://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha=14350',
    },
    photo: {
      file: 'stage-orconcocha.webp',
      sourceUrl:
        'https://commons.wikimedia.org/wiki/File:Laguna_Orconcocha_vista_quebrada_Llanganuco.jpg',
      credit: 'LizMejiaPe',
      license: 'CC BY-SA 4.0',
    },
    panorama: { slug: 'laguna-orconcocha-of-llanganuco-peru', coverage: 'place' },
  },
  laguna69: {
    name: 'Laguna 69',
    coordinates: {
      latitude: -9.010526315,
      longitude: -77.61209668,
      sourceUrl: MINCETUR_COORDINATES,
    },
    elevation: {
      meters: 4604,
      sourceUrl:
        'https://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha=2089',
    },
    photo: {
      file: 'stage-laguna-69.webp',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Laguna_69,_Huaraz,_Peru.jpg',
      credit: 'Christian Cruzado',
      license: 'CC BY 2.0',
    },
    panorama: { slug: 'the-hidden-gem-of-the-andes-laguna-69', coverage: 'place' },
  },
  portachuelo: {
    name: 'Mirador Natural de Portachuelo',
    coordinates: {
      latitude: -9.043325681,
      longitude: -77.59741902,
      sourceUrl: MINCETUR_COORDINATES,
    },
    elevation: {
      meters: 4580,
      sourceUrl:
        'https://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha=1714',
    },
    photo: {
      file: 'stage-portachuelo.webp',
      sourceUrl:
        'https://commons.wikimedia.org/wiki/File:Nevado_Huandoy_Sur_desde_el_Portachuelo_de_Llanganuco.jpg',
      credit: 'DomiBer',
      license: 'CC BY-SA 4.0',
    },
    panorama: { slug: 'dragon-s-jaw-the-valley-of-llanganuco', coverage: 'area' },
  },
} as const satisfies Record<string, StagePlace>;

// References for the visual demo only. The simulated weather queries continue to use synthetic cells.
const catalogPlaces: Record<string, Record<string, keyof typeof places>> = {
  'demo-ridge': {
    r1: 'chinancocha',
    'r-ascent': 'orconcocha',
    r2: 'laguna69',
    'r-descent': 'orconcocha',
    r3: 'chinancocha',
  },
  'demo-valley': {
    v1: 'chinancocha',
    'v-ascent': 'orconcocha',
    v2: 'portachuelo',
    'v-descent': 'orconcocha',
    v3: 'chinancocha',
  },
};

export function getStagePlace(itineraryId: string, stageId: string): StagePlace | undefined {
  const place = catalogPlaces[itineraryId]?.[stageId];
  return place ? places[place] : undefined;
}
