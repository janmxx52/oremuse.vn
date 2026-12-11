import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowDown, Heart, Menu, Search, ShoppingBag, X } from 'lucide-react'
import { gsap } from 'gsap'
import { looks, products, productsForModel, runwayModels, type Model, type Product } from './data/lookbook'

function Figure({ model }: { model: Model }) {
  const [imageFailed, setImageFailed] = useState(false)
  if (model.image && !imageFailed) return <img className="model-image" src={model.image} alt={`Runway ${model.id}`} onError={() => setImageFailed(true)} />
  return <div className={`figure-placeholder ${model.id}`} style={{ '--garment': model.outfit, '--skin-tone': model.skin } as React.CSSProperties} aria-hidden="true">
    <span className="figure-hair" /><span className="figure-head" /><span className="figure-neck" />
    <span className="figure-arm figure-arm-left" /><span className="figure-arm figure-arm-right" />
    <span className="figure-dress" /><span className="figure-leg figure-leg-left" /><span className="figure-leg figure-leg-right" />
  </div>
}

function ProductArtwork({ product }: { product: Product }) {
  const [imageFailed, setImageFailed] = useState(false)
  if (product.image && !imageFailed) return <img src={product.image} className="product-image" alt={product.name} onError={() => setImageFailed(true)} />
  return <div className={`product-placeholder item-${product.id}`} aria-hidden="true"><i /><b /></div>
}

const runwaySequence = [runwayModels[0], ...runwayModels.slice(1).reverse()]
const runwayEntries = Array.from({ length: 3 }, (_, copy) => runwaySequence.map((model, index) => ({ model, index: copy * runwaySequence.length + index }))).flat()
const runwaySlots = [.73, .49, .34, .22, .12, .04]
const runwayScales = [1, .7, .53, .4, .29, .2]
const runwayOpacities = [1, .78, .55, .34, .18, .07]
const runwayBlurs = [0, .7, 2.2, 4.5, 7, 10]

function interpolateStops(stops: number[], distance: number) {
  const start = Math.floor(distance)
  const fraction = distance - start
  const from = stops[Math.min(start, stops.length - 1)]
  const to = stops[Math.min(start + 1, stops.length - 1)]
  return from + (to - from) * fraction
}

function horizontalPose(offset: number) {
  if (offset <= 0) {
    const distance = -offset
    if (distance <= 5) return {
      x: interpolateStops(runwaySlots, distance),
      scale: interpolateStops(runwayScales, distance),
      opacity: interpolateStops(runwayOpacities, distance),
      blur: interpolateStops(runwayBlurs, distance),
    }
    return { x: runwaySlots[5] - (distance - 5) * .12, scale: .2, opacity: 0, blur: 10 }
  }
  return {
    x: runwaySlots[0] + offset * .2,
    scale: Math.max(.2, 1 - offset * .3),
    opacity: Math.max(0, 1 - offset),
    blur: Math.min(10, offset * 4),
  }
}

function mobilePose(offset: number) {
  const mobileSlots = [.5, .27, .15, .07, .01, -.05]
  const mobileScales = [.72, .54, .4, .29, .19, .12]
  const mobileOpacities = [.9, .58, .34, .18, .08, .02]
  const mobileBlurs = [0, 1, 3, 5, 7, 9]
  if (offset <= 0) {
    const distance = -offset
    if (distance <= 5) return {
      x: interpolateStops(mobileSlots, distance),
      scale: interpolateStops(mobileScales, distance),
      opacity: interpolateStops(mobileOpacities, distance),
      blur: interpolateStops(mobileBlurs, distance),
    }
    return { x: mobileSlots[5] - (distance - 5) * .12, scale: .12, opacity: 0, blur: 9 }
  }
  return {
    x: mobileSlots[0] + offset * .24,
    scale: Math.max(.12, .72 - offset * .2),
    opacity: Math.max(0, .9 - offset),
    blur: Math.min(9, offset * 4),
  }
}

function App() {
  const [lookIndex, setLookIndex] = useState(0)
  const [productExit, setProductExit] = useState<{ items: [Product, Product, Product]; direction: number; token: number } | null>(null)
  const [saved, setSaved] = useState<string[]>([])
  const [cartCount, setCartCount] = useState(0)
  const [activeProduct, setActiveProduct] = useState<Product | null>(null)
  const [selectedSize, setSelectedSize] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchText, setSearchText] = useState('')
  const [toast, setToast] = useState('')
  const touchStart = useRef<[number, number] | null>(null)
  const wheelHandler = useRef<((event: WheelEvent) => void) | null>(null)
  const wheelGesture = useRef({ delta: 0, fired: false, timer: 0 })
  const transitioning = useRef(false)
  const transitionTimer = useRef(0)
  const stageRef = useRef<HTMLElement | null>(null)
  const modelNodes = useRef<(HTMLButtonElement | null)[]>([])
  const lookIndexRef = useRef(0)
  const virtualStepTarget = useRef(0)
  const trackPositionTarget = useRef(6)
  const trackState = useRef<{ position: number } | null>(null)
  const moveTrack = useRef<((value: number) => void) | null>(null)
  const navigationDirection = useRef(1)
  const productTransitionToken = useRef(0)
  const look = looks[lookIndex]
  const currentModel = runwayModels[lookIndex]
  const visibleProducts = productsForModel(currentModel)
  const modelInstances = runwayEntries.filter((entry) => entry.model.id === currentModel.id)
  const activeInstance = modelInstances.reduce((nearest, entry) => Math.abs(entry.index - trackPositionTarget.current) < Math.abs(nearest.index - trackPositionTarget.current) ? entry : nearest, modelInstances[0]).index

  const navigate = (lookSteps: number) => {
    if (!lookSteps || transitioning.current || activeProduct || menuOpen || searchOpen) return
    const step = Math.sign(lookSteps)
    if (document.activeElement instanceof HTMLElement && document.activeElement.classList.contains('runway-model')) {
      stageRef.current?.focus({ preventScroll: true })
    }
    transitioning.current = true
    window.clearTimeout(transitionTimer.current)
    transitionTimer.current = window.setTimeout(() => { transitioning.current = false }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 80 : 1180)
    navigationDirection.current = step
    virtualStepTarget.current += step
    let nextPosition = trackPositionTarget.current - step
    let rebase = 0
    while (nextPosition < 6) { nextPosition += 6; rebase += 6 }
    while (nextPosition > 11) { nextPosition -= 6; rebase -= 6 }
    if (rebase && trackState.current) trackState.current.position += rebase
    trackPositionTarget.current = nextPosition
    moveTrack.current?.(nextPosition)
    const nextIndex = ((Math.round(virtualStepTarget.current) % looks.length) + looks.length) % looks.length
    if (nextIndex !== lookIndexRef.current) {
      setProductExit({ items: productsForModel(runwayModels[lookIndexRef.current]), direction: step, token: ++productTransitionToken.current })
      lookIndexRef.current = nextIndex
      setLookIndex(nextIndex)
    }
  }
  const showToast = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2200)
  }

  useLayoutEffect(() => {
    const stage = stageRef.current
    const nodes = modelNodes.current.filter((node): node is HTMLButtonElement => node !== null)
    if (!stage || nodes.length !== runwayEntries.length) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const track = { position: trackPositionTarget.current }
    trackState.current = track
    let width = stage.clientWidth
    let height = stage.clientHeight
    let compact = window.matchMedia('(max-width: 820px)').matches
    const setters = nodes.map((node) => ({
      xPercent: gsap.quickSetter(node, 'xPercent'),
      x: gsap.quickSetter(node, 'x', 'px'),
      y: gsap.quickSetter(node, 'y', 'px'),
      scale: gsap.quickSetter(node, 'scale'),
      opacity: gsap.quickSetter(node, 'opacity'),
      filter: gsap.quickSetter(node, 'filter'),
      zIndex: gsap.quickSetter(node, 'zIndex'),
    }))
    const renderTrack = () => {
      nodes.forEach((node, index) => {
        const entry = runwayEntries[index]
        const offset = entry.index - track.position
        const pose = compact ? mobilePose(offset) : horizontalPose(offset)
        const depth = Math.max(0, 1 - Math.abs(offset) / 6)
        const setter = setters[index]
        setter.xPercent(-50)
        setter.x(width * pose.x)
        setter.y(-(1 - pose.scale) * height * .04)
        setter.scale(pose.scale)
        setter.opacity(pose.opacity)
        setter.filter(`blur(${pose.blur}px)`)
        setter.zIndex(Math.round(10 + depth * 100))
        node.style.pointerEvents = pose.opacity < .04 ? 'none' : 'auto'
      })
    }
    const moveTo = gsap.quickTo(track, 'position', { duration: reduceMotion ? .01 : 1.12, ease: 'power2.inOut' })
    moveTo.tween.eventCallback('onUpdate', renderTrack)
    moveTrack.current = moveTo
    const updateRunwaySize = () => {
      width = stage.clientWidth
      height = stage.clientHeight
      compact = window.matchMedia('(max-width: 820px)').matches
      renderTrack()
    }
    const resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(updateRunwaySize)
      : null
    if (resizeObserver) {
      resizeObserver.observe(stage)
    } else {
      window.addEventListener('resize', updateRunwaySize)
    }
    renderTrack()

    return () => {
      if (resizeObserver) {
        resizeObserver.disconnect()
      } else {
        window.removeEventListener('resize', updateRunwaySize)
      }
      moveTo.tween.kill()
      window.clearTimeout(transitionTimer.current)
      moveTrack.current = null
      trackState.current = null
    }
  }, [])

  useEffect(() => {
    const locked = Boolean(activeProduct || menuOpen || searchOpen)
    if (!locked) return
    const previousBodyOverflow = document.body.style.overflow
    const previousRootOverflow = document.documentElement.style.overflow
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousBodyOverflow
      document.documentElement.style.overflow = previousRootOverflow
    }
  }, [activeProduct, menuOpen, searchOpen])

  useEffect(() => () => {
    window.clearTimeout(wheelGesture.current.timer)
    window.clearTimeout(transitionTimer.current)
  }, [])

  useLayoutEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const cards = gsap.utils.toArray<HTMLElement>('.products-scene .product-card')
    const oldCards = gsap.utils.toArray<HTMLElement>('.products-scene.is-outgoing .product-card')
    const newCards = gsap.utils.toArray<HTMLElement>('.products-scene.is-incoming .product-card')
    const copy = gsap.utils.toArray<HTMLElement>('.look-info-animated')
    const duration = reduceMotion ? .01 : .82
    const timeline = gsap.timeline({ onComplete: () => setProductExit(null) })
    if (oldCards.length) timeline.to(oldCards, { x: 22 * navigationDirection.current, y: -3, autoAlpha: 0, duration: duration * .48, stagger: .045, ease: 'power2.in' }, 0)
    if (newCards.length) timeline.fromTo(newCards, { x: -22 * navigationDirection.current, y: 7, autoAlpha: 0 }, { x: 0, y: 0, autoAlpha: 1, duration: duration * .78, stagger: .075, ease: 'power3.out', overwrite: true }, .08)
    if (copy.length) timeline.fromTo(copy, { x: -12 * navigationDirection.current, y: 5, autoAlpha: 0 }, { x: 0, y: 0, autoAlpha: 1, duration: duration * .64, stagger: .04, ease: 'power2.out', overwrite: true }, .12)
    if (!productExit && !newCards.length) {
      timeline.fromTo(cards, { y: reduceMotion ? 0 : 8, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: reduceMotion ? .01 : .55, stagger: .05, ease: 'power2.out' }, 0)
    }
    return () => { timeline.kill(); gsap.killTweensOf([...cards, ...copy]) }
  }, [lookIndex])

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveProduct(null); setMenuOpen(false); setSearchOpen(false)
      }
      if (activeProduct || searchOpen || menuOpen) return
      if (event.repeat) return
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') { event.preventDefault(); navigate(1) }
      if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') { event.preventDefault(); navigate(-1) }
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [activeProduct, searchOpen, menuOpen])

  const handleWheel = (event: WheelEvent) => {
    if (activeProduct || menuOpen || searchOpen) return
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
    if (!delta) return
    event.preventDefault()
    const pixels = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? delta * 16 : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? delta * window.innerHeight : delta
    const gesture = wheelGesture.current
    gesture.delta += pixels
    window.clearTimeout(gesture.timer)
    gesture.timer = window.setTimeout(() => { gesture.delta = 0; gesture.fired = false }, 180)
    if (gesture.fired || Math.abs(gesture.delta) < 12) return
    gesture.fired = true
    navigate(Math.sign(gesture.delta))
  }
  wheelHandler.current = handleWheel

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const onWheel = (event: WheelEvent) => wheelHandler.current?.(event)
    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => stage.removeEventListener('wheel', onWheel)
  }, [])

  const toggleSaved = (id: string) => setSaved((current) => current.includes(id) ? current.filter((savedId) => savedId !== id) : [...current, id])
  const addToBag = (product: Product) => {
    setCartCount((current) => current + 1)
    setActiveProduct(null)
    showToast(`${product.name} added to cart`)
  }

  return <div className="storefront">
    <header className="site-header">
      <div className="header-main">
        <a href="#stage" className="brand" aria-label="The Style Loft home"><span className="brand-seal"><b>ORE</b></span><span>OREMUSE</span></a>
        <nav className="primary-nav" aria-label="Main navigation">
          <a className="is-active" href="#">RUNWAY</a><a href="https://www.instagram.com/oremuse.label/" target="_blank" rel="noreferrer">OREMUSE</a><a href="#">LOOKBOOK</a><a href="https://www.instagram.com/oremuse.label/" target="_blank" rel="noreferrer">DM TO ORDER</a>
        </nav>
        <div className="header-tools">
          <a className="instagram-link" href="https://www.instagram.com/oremuse.label/" target="_blank" rel="noreferrer">INSTAGRAM</a>
          <button aria-label="Search" onClick={() => setSearchOpen(true)}><Search /></button>
          <button aria-label="Saved pieces" onClick={() => showToast(saved.length ? `${saved.length} saved piece${saved.length === 1 ? '' : 's'}` : 'No saved pieces yet')}><Heart /></button>
          <button aria-label="Shopping bag" onClick={() => showToast(cartCount ? `${cartCount} item${cartCount === 1 ? '' : 's'} in your cart` : 'Your cart is empty')}><ShoppingBag /></button>
          <button className="cart-label" onClick={() => showToast(cartCount ? `${cartCount} item${cartCount === 1 ? '' : 's'} in your cart` : 'Your cart is empty')}>CART ({cartCount})</button>
          <button className="mobile-menu" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Menu /></button>
        </div>
      </div>
      <nav className="department-nav" aria-label="Departments">
        {['COLLECTIONS', 'CLOTHING', 'LOOKBOOK', 'BEAUTY', 'ACCESSORIES', 'OUR COMMUNITY'].map((item) => <a href="#" key={item}>{item}</a>)}
      </nav>
    </header>

    <main className="main-layout">
      <section ref={stageRef} className="runway-stage" id="stage" tabIndex={-1} aria-label={`${currentModel.name}, look ${look.number}`}
        onPointerDown={(event) => { if (event.pointerType !== 'touch' || activeProduct || menuOpen || searchOpen) return; touchStart.current = [event.clientX, event.clientY]; event.currentTarget.setPointerCapture(event.pointerId) }}
        onPointerUp={(event) => { if (event.pointerType !== 'touch' || !touchStart.current) return; const deltaX = event.clientX - touchStart.current[0]; const deltaY = event.clientY - touchStart.current[1]; if (Math.abs(deltaX) > 54 && Math.abs(deltaX) > Math.abs(deltaY)) navigate(deltaX < 0 ? 1 : -1); touchStart.current = null }}
        onPointerCancel={() => { touchStart.current = null }}>
        <div className="runway-track" aria-label="Horizontal runway models">
          {runwayEntries.map((entry, index) => {
            const modelIndex = runwayModels.findIndex((model) => model.id === entry.model.id)
            const offset = entry.index - activeInstance
            const visible = offset <= 0 && offset >= -5
            let steps = (modelIndex - lookIndex + runwayModels.length) % runwayModels.length
            if (steps > runwayModels.length / 2) steps -= runwayModels.length
            return <button ref={(node) => { modelNodes.current[index] = node }} className={`runway-model ${entry.index === activeInstance ? 'is-active' : 'is-background'}`} key={`${entry.index}-${entry.model.id}`} style={{ '--garment': entry.model.outfit } as React.CSSProperties} onClick={() => visible && steps && navigate(Math.sign(steps))} aria-label={`View ${entry.model.name}`} aria-hidden={!visible} tabIndex={visible ? 0 : -1}>
              <Figure model={entry.model} />
          </button>})}
        </div>
        <div className="campaign-copy">
          <a className="account-name" href="https://www.instagram.com/the_style.loft.ph/" target="_blank" rel="noreferrer">@oremuse.vn</a>
          <h1 className="look-info-animated">WEAR WHAT VIBES<br />WITH YOUR MOOD.</h1>
          <div className="profile-stats look-info-animated"><span><b>127</b> posts</span><span><b>2,083</b> followers</span><span><b>73</b> following</span></div>
          <p className="support-copy look-info-animated">Building our followers,<br />Thank’s for supporting our page</p>
          <a className="order-link look-info-animated" href="https://ig.me/m/the_style.loft.ph" target="_blank" rel="noreferrer">Phương Thảo</a>
          <p className="owner-line look-info-animated">Owner <a href="https://www.instagram.com/rachelleshannedc/" target="_blank" rel="noreferrer">@oremuse.vn</a></p>
        </div>
        <div className="look-stamp"><div className="look-number"><span>LOOK</span><span className="look-roll" key={look.number}>{look.number}</span></div><strong className="model-name look-info-animated" key={currentModel.id}>{currentModel.name}</strong><span className="model-description look-info-animated" key={`${currentModel.id}-description`}>{look.description}</span><span className="collection-note">AN EDIT OF EVERYDAY ELEGANCE</span></div>
        {/* <div className="stage-controls" aria-label="Runway controls">
          <button aria-label="Previous look" onClick={() => navigate(-1)}><ArrowUp /></button>
          <span>{look.number} <i>/ 20</i></span>
          <button aria-label="Next look" onClick={() => navigate(1)}><ArrowDown /></button>
        </div> */}
        <div className="wheel-hint"><ArrowDown /> SCROLL TO CHANGE LOOK</div>
      </section>

      <aside className="product-rail" aria-label={`Three pieces for ${currentModel.name}`}>
        {productExit && <div className="products-scene is-outgoing" key={`outgoing-${productExit.token}`} aria-hidden="true">{productExit.items.map((product, index) => <article className={`product-card ${index % 2 ? 'is-white' : ''}`} key={product.id}><div className="product-shot"><ProductArtwork product={product} /></div><div className="product-meta"><div><h2>{product.name}</h2><span>{product.price}</span></div></div></article>)}</div>}
        <div className={`products-scene ${productExit ? 'is-incoming' : 'is-current'}`} key={`products-${currentModel.id}`}>
        {visibleProducts.map((product, index) => <article className={`product-card ${index % 2 ? 'is-white' : ''}`} key={product.id}>
          <button className={`favorite-button ${saved.includes(product.id) ? 'is-saved' : ''}`} aria-label={`${saved.includes(product.id) ? 'Unsave' : 'Save'} ${product.name}`} aria-pressed={saved.includes(product.id)} onClick={() => toggleSaved(product.id)}><Heart /></button>
          <button className="product-shot" onClick={() => { setActiveProduct(product); setSelectedSize('') }} aria-label={`View ${product.name}`}><ProductArtwork product={product} /></button>
          <div className="product-meta"><div><h2>{product.name}</h2><span>{product.price}</span></div><button className="add-button" aria-label={`Add ${product.name} to cart`} onClick={() => addToBag(product)}><i /></button></div>
        </article>)}
        </div>
        <div className="rail-progress"><span style={{ transform: `translateY(${lookIndex * 100}%)` }} /></div>
      </aside>
    </main>

    {searchOpen && createPortal(<div className="search-panel" role="dialog" aria-modal="true" aria-label="Search pieces"><button className="close-panel" aria-label="Close search" onClick={() => setSearchOpen(false)}><X /></button><span>SEARCH THE STYLE LOFT</span><input autoFocus value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Search pieces" />{products.filter((product) => `${product.name} ${product.category}`.toLowerCase().includes(searchText.toLowerCase())).map((product) => <button className="search-result" key={product.id} onClick={() => { setSearchOpen(false); setActiveProduct(product) }}>{product.name}<small>{product.price}</small></button>)}</div>, document.body)}
    {activeProduct && createPortal(<div className="modal-backdrop" onClick={() => setActiveProduct(null)}><section className="product-modal" role="dialog" aria-modal="true" aria-label={activeProduct.name} onClick={(event) => event.stopPropagation()}>
      <button className="close-panel" aria-label="Close product detail" onClick={() => setActiveProduct(null)}><X /></button><div className="modal-art"><ProductArtwork product={activeProduct} /></div><div className="modal-copy"><span>{activeProduct.category}</span><h2>{activeProduct.name}</h2><strong>{activeProduct.price}</strong><p>A considered piece from the current Style Loft runway edit.</p><div className="sizes"><span>SELECT SIZE</span>{['XS', 'S', 'M', 'L'].map((size) => <button className={selectedSize === size ? 'chosen' : ''} key={size} onClick={() => setSelectedSize(size)}>{size}</button>)}</div><button className="modal-add" onClick={() => addToBag(activeProduct)}>ADD TO CART <ShoppingBag /></button></div>
    </section></div>, document.body)}
    {menuOpen && createPortal(<div className="mobile-navigation" role="dialog" aria-modal="true" aria-label="Navigation"><button className="close-panel" aria-label="Close navigation" onClick={() => setMenuOpen(false)}><X /></button><span className="mobile-brand">THE STYLE LOFT</span>{['RUNWAY', 'THE LOFT', 'LOOKBOOK', 'COLLECTIONS', 'CLOTHING', 'BEAUTY', 'ACCESSORIES', 'OUR COMMUNITY', 'INSTAGRAM', 'CART', 'DM TO ORDER'].map((item) => <a href={item === 'INSTAGRAM' ? 'https://www.instagram.com/the_style.loft.ph/' : '#stage'} key={item} onClick={() => setMenuOpen(false)}>{item}</a>)}</div>, document.body)}
    {toast && createPortal(<div className="toast">{toast}</div>, document.body)}
  </div>
}

export default App
