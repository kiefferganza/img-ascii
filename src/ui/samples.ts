export interface Sample {
  file: string
  thumbnail: string
  name: string
  /** What the picture shows, for people who cannot see it. */
  alt: string
  /** Left out for a picture made for this product. Details are in docs/samples.md. */
  credit?: { text: string; url: string }
}

/** The first one opens with the page. */
export const SAMPLES: readonly [Sample, ...Sample[]] = [
  {
    file: '/samples/planet.png',
    thumbnail: '/samples/thumbnails/planet.jpg',
    name: 'Ringed planet',
    alt: 'a striped blue planet with orange rings among stars',
  },
  {
    file: '/samples/van-gogh.jpg',
    thumbnail: '/samples/thumbnails/van-gogh.jpg',
    name: 'Van Gogh',
    alt: 'Vincent van Gogh in a yellow straw hat',
    credit: {
      text: 'Van Gogh, The Met',
      url: 'https://www.metmuseum.org/art/collection/search/436532',
    },
  },
  {
    file: '/samples/vase.jpg',
    thumbnail: '/samples/thumbnails/vase.jpg',
    name: 'Vase',
    alt: 'a round red and cream vase decorated with a reclining figure',
    credit: {
      text: 'Crane, Cleveland Museum of Art',
      url: 'https://www.clevelandart.org/art/2017.208',
    },
  },
  {
    file: '/samples/red-fuji.jpg',
    thumbnail: '/samples/thumbnails/red-fuji.jpg',
    name: 'Red Fuji',
    alt: 'Mount Fuji glowing red under a blue sky with rows of cloud',
    credit: {
      text: 'Hokusai, Cleveland Museum of Art',
      url: 'https://www.clevelandart.org/art/1930.189',
    },
  },
  {
    file: '/samples/horse.gif',
    thumbnail: '/samples/thumbnails/horse.jpg',
    name: 'Galloping horse',
    alt: 'a jockey riding a galloping horse',
    credit: {
      text: 'Muybridge, Wikimedia Commons',
      url: 'https://commons.wikimedia.org/wiki/File:Muybridge_race_horse_animated.gif',
    },
  },
]
