const getTypeColor = type => {
	const normal = '#F5F5F5'
	return {
		normal,
		fire: '#FDDFDF',
		grass: '#DEFDE0',
		electric: '#FCF7DE',
		ice: '#DEF7FD',
		water: '#DEF7FD',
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

// ENDPOINT DA POKEAPI
// "https://pokeapi.co/api/v2/ability/?limit=20&offset=20"

const getPokemonsIds = pokeApiResults => pokeApiResults.map(({url}) => {
	const urlAsArray = DOMPurify.sanitize(url).split('/')
	return urlAsArray.at(urlAsArray.length - 2)
})


const getOnlyFulfilled = async ({arr, func}) => {
	const promisses = arr.map(func)
	const responses = await Promise.allSettled(promisses)
	return responses.filter(response => response.status === 'fulfilled')
}

const getPokemons = async (pokeApiResults) => {
	const promisses = pokeApiResults.map(result => fetch(result.url))
	const responses = await Promise.allSettled(promisses)
	const fulfilled = responses.filter(response => response.status === 'fulfilled')
	const pokePromisses = fulfilled.map(url => url.value.json())
	return await Promise.all(pokePromisses)
}

const sumValues = (arr) => {
	return arr.reduce((accumulator, current) => parseInt(accumulator) + parseInt(current), 0)
}

// AO CARREGAR A PÁGINA
// BUSCAR POKÉMONS E EXIBIR NA TELA
const getPokemonsArrays = async () => {
	try {
		const response = await fetch('https://pokeapi.co/api/v2/pokemon?limit=15&offset=0')
		
		if (!response.ok) {
			throw new Error('Não foi possível obter informações de "pokeapi.co"')
		}

		// json para objeto javascript, com uma expressão para desestruturar o resultado da api
		const { results: pokeApiResults } = await response.json()
		const tmpPokemons = await getPokemons(pokeApiResults)
		console.log(tmpPokemons)
		const ids =  tmpPokemons.map(obj => DOMPurify.sanitize(obj.id))
		const names = tmpPokemons.map(obj => DOMPurify.sanitize(obj.name))
		const heights = tmpPokemons.map(obj => DOMPurify.sanitize(obj.height))
		const weights = tmpPokemons.map(obj => DOMPurify.sanitize(obj.weight))
		const types = tmpPokemons.map(obj => obj.types.map(info => DOMPurify.sanitize(info.type.name)))
		const statsValues = tmpPokemons.map(obj => obj.stats.map(info => DOMPurify.sanitize(info.base_stat)))
		const statsInfos = tmpPokemons.map(obj => obj.stats.map(info => DOMPurify.sanitize(info.stat.name)))
		const sprites =  tmpPokemons.map(obj => DOMPurify.sanitize(obj.sprites.other['official-artwork'].front_default))
		const shinies =  tmpPokemons.map(obj => DOMPurify.sanitize(obj.sprites.other['official-artwork'].front_shiny))
		// const sprites =  tmpPokemons.map(obj => obj.sprites.other.home.front_default)
		// const shinies =  tmpPokemons.map(obj => obj.sprites.other.home.front_shiny)
		const pokemons = ids.map((id, i) => ({id: ids[i], name: names[i], height: heights[i], weight: weights[i], types: types[i], stats: statsInfos[i], values: statsValues[i], total: sumValues(statsValues[i]),img: sprites[i], shiny: shinies[i]})) 
		return pokemons
	} catch (error) {
		console.log('Executou handlePageLoaded', error)	
	}
}


// RENDERIZAR POKEMONS NA TELA - CONTINUAR EM 38 MIN
const renderPokemons = pokemons =>
{
	const ul = document.querySelector('[data-js="pokemons-list"]')
	const fragment = document.createDocumentFragment()

	pokemons.forEach(pokemon => {
		const li = document.createElement('li')
		const imgDefault = document.createElement('img')
		const imgShiny = document.createElement('img')
		const nameContainer = document.createElement('h2')
		const typeContainer = document.createElement('p')
		const types = pokemon.types.join(' | ').toUpperCase()
		const firstType = pokemon.types[0].toLowerCase()

		imgDefault.setAttribute('src', pokemon.img)
		imgDefault.setAttribute('alt', pokemon.name)
		imgDefault.setAttribute('class', 'card-image')
		imgShiny.setAttribute('src', pokemon.shiny)
		imgShiny.setAttribute('alt', `${pokemon.name} (Shiny)`)
		li.setAttribute('class', `card ${firstType}`)
		li.style.setProperty('--type-color', getTypeColor(firstType))

		nameContainer.textContent = `${pokemon.id}. ${pokemon.name.toUpperCase()}`
		nameContainer.setAttribute('class', 'card-title')
		typeContainer.textContent = types.length > 1 ? types : firstType.toUpperCase()
		typeContainer.setAttribute('class', 'card-subtitle')
		li.append(imgDefault, nameContainer, typeContainer)
		fragment.append(li)
	})
	ul.append(fragment)
}

// obtem a proxima paginacao contendo mais 15 pokemons
// utiliza uma api do navegador chamado IntersectionObserver
// 1h10 <<<---- PAROU NESTE TEMPO
const handleNextPokemonRender = () =>
{
	const pokemonsObserver = new IntersectionObserver(([lastPokemon], observer) => {
		if(!lastPokemon.isIntersecting) { return }
		console.log('Executa uma ação quando o elemento estiver visivel')
		observer.unobserve(lastPokemon.target)
		console.log(`Deixou de observar a ultima <li> ${lastPokemon.target}`)
	}, {rootMargin: '200px'})
	const lastPokemon = document.querySelector('[data-js="pokemons-list"]').lastChild
	pokemonsObserver.observe(lastPokemon)
}

const handlePageLoaded = async () => {
	const pokemons = await getPokemonsArrays()
	renderPokemons(pokemons)
	handleNextPokemonRender()
}



handlePageLoaded();