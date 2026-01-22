const getTypeColor = type => {
  const normal = '#F5F5F5'
  return {
    normal,
    fire: '#FDDFDF',
    grass: '#DEFDE0',
    electric: '#FCF7DE',
    ice: '#DEF3FD',
    water: '#DEF3FD',
    ground: '#F4E7DA',
    rock: '#D5D5D4',
    fairy: '#FCEAFF',
    poison: '#98D7A5',
    bug: '#F8D5A3',
    ghost: '#CAC0F7',
    dragon: '#97B3E6',
    psychic: '#EAEDA1',
    fighting: '#E6E0D4'
  }[type] || normal
}

const getOnlyFulfilled = async ({ func, arr }) => {
  const promises = arr.map(func)
  const responses = await Promise.allSettled(promises)
  return responses.filter(response => response.status === 'fulfilled')
}

const getPokemonsObj = async (pokeApiResults) => {
  const fulfilled = await getOnlyFulfilled({ arr: pokeApiResults, func: result => fetch(result.url) })
  const pokePromises = fulfilled.map(url => url.value.json())
  return await Promise.all(pokePromises)
}

const getPokemonsTypes = (pokemons) => {
  return pokemons.map(poke => poke.types.map(info => DOMPurify.sanitize(info.type.name)))
}

const getPokemonsIds = (pokemons) => {
  return pokemons.map(poke => DOMPurify.sanitize(poke.id))
}

const getPokemonsNames = (pokemons) => {
  return pokemons.map(poke => DOMPurify.sanitize(poke.name))
}

const getPokemonsImages = async (ids) => {
  const fulfilled = await getOnlyFulfilled({ arr: ids, func: id => fetch(`./assets/img/${id}.png`) })
  return fulfilled.map(response => response.value.url)
}

const paginationInfo = (() => {
  // IIFE
  // singleton like
  const limit = 15
  let offset = 0

  const getLimit = () => limit
  const getOffset = () => offset
  const incrementOffset = () => offset += limit

  return { getLimit, getOffset, incrementOffset }
})()

const getPokemons = async () => {
  try {
    const { getLimit, getOffset, incrementOffset } = paginationInfo
    const response = await fetch(`https://pokeapi.co/api/v2/pokemon?offset=${getOffset()}&limit=${getLimit()}`)
    if (!response.ok) {
      throw new Error('Não foi possível obter as informações')
    }
    const { results: pokeApiResults } = await response.json()
    const pokemons = await getPokemonsObj(pokeApiResults)
    const ids = getPokemonsIds(pokemons)
    const types = getPokemonsTypes(pokemons)
    const names = getPokemonsNames(pokemons)
    const imgs = await getPokemonsImages(ids)
    const arrPokemons = ids.map((id, i) => ({ id, name: names[i], types: types[i], imgUrl: imgs[i] }))

    incrementOffset()
    return arrPokemons
  } catch (error) {
    console.log('Algo deu errado:', error)
  }
}

const renderPokemons = (arrPokemons) => {
  const ul = document.querySelector('[data-js="pokemons-list"]')
  const fragment = document.createDocumentFragment()

  arrPokemons.forEach(({ id, name, types, imgUrl }) => {
    const li = document.createElement('li')
    const img = document.createElement('img')
    const nameContainer = document.createElement('h2')
    const typeContainer = document.createElement('p')
    const [firstType] = types

    img.setAttribute('src', imgUrl)
    img.setAttribute('alt', name)
    img.setAttribute('class', 'card-image')
    li.setAttribute('class', `card ${firstType}`)
    li.style.setProperty('--type-color', getTypeColor(firstType))

    nameContainer.textContent = `${id}. ${name[0].toUpperCase()}${name.slice(1)}`
    typeContainer.textContent = types.length > 1 ? types.join(' | ') : firstType

    li.append(img, nameContainer, typeContainer)

    fragment.append(li)
  })
  ul.append(fragment)
}

const observeLastPokemon = (pokemonsObserver) => {
  const lastPokemon = document.querySelector('[data-js="pokemons-list"]').lastChild
  pokemonsObserver.observe(lastPokemon)
}

const handleNextPokemonsRender = () => {
  // obter o ultimo pokemon carregado quando a metade dele aparecer na tela
  const pokemonsObserver = new IntersectionObserver(async ([lastPokemon], observer) => {
    if (!lastPokemon.isIntersecting) {
      return
    }

    observer.unobserve(lastPokemon.target)

    if (paginationInfo.getOffset() === 150) {
      return
    }

    const arrPokemons = await getPokemons()
    renderPokemons(arrPokemons)
    observeLastPokemon(pokemonsObserver)
  }, { rootMargin: '500px' })

  observeLastPokemon(pokemonsObserver)
}

// quando a pagina for carregada, buscar os pokemons e renderizar na tela
const handlePageLoaded = async () => {
  const arrPokemons = await getPokemons()
  renderPokemons(arrPokemons)
  handleNextPokemonsRender()
}

handlePageLoaded()