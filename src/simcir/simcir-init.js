import HTTP from '@/api/http'
import cryptoRandomString  from 'crypto-random-string'

//
// SimcirJS
//
// Copyright (c) 2014 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//  http://www.opensource.org/licenses/mit-license.php
//

// includes following device types:
//  In
//  Out
//  Joint


const simcir = {}
// console.log('simcir')

//
// https://github.com/kazuhikoarase/lessQuery
//
simcir.$ = (function () {
  const debug = location.hash == '#debug'

  const cacheIdKey = '.lessqCacheId'
  let cacheIdSeq = 0
  const cache = {}

  const getCache = function (elm) {
    let cacheId = elm[cacheIdKey]
    // console.log(cacheId);
    if (typeof cacheId === 'undefined') {
      elm[cacheIdKey] = cacheId = cacheIdSeq++
      cache[cacheId] = debug ? { e: elm } : {}
    }
    // cache[cacheId] = cache[cacheId] || {}
    return cache[cacheId]
  }

  const hasCache = function (elm) {
    return typeof elm[cacheIdKey] !== 'undefined'
  }

  if (debug) {
    let lastKeys = {}
    var showCacheCount = function () {
      let cnt = 0
      const keys = {}
      for (const k in cache) {
        cnt += 1
        // if (!lastKeys[k]) {
        //   console.log(cache[k])
        // }
        keys[k] = true
      }
      lastKeys = keys
      // console.log(`cacheCount:${cnt}`)
      window.setTimeout(showCacheCount, 5000)
    }
    showCacheCount()
  }

  var removeCache = function (elm) {
    if (typeof elm[cacheIdKey] !== 'undefined') {
      // remove all listeners
      const cacheId = elm[cacheIdKey]
      const { listenerMap } = cache[cacheId]
      for (const type in listenerMap) {
        const listeners = listenerMap[type]
        for (let i = 0; i < listeners.length; i += 1) {
          elm.removeEventListener(type, listeners[i])
        }
      }

      // delete refs
      delete elm[cacheIdKey]
      delete cache[cacheId]
    }

    while (elm.firstChild) {
      removeCache(elm.firstChild)
      elm.removeChild(elm.firstChild)
    }
  }

  const getData = function (elm) {
    if (!getCache(elm).data) { getCache(elm).data = {} }
    return getCache(elm).data
  }

  const getListeners = function (elm, type) {
    if (!getCache(elm).listenerMap) {
      getCache(elm).listenerMap = {}
    }
    if (!getCache(elm).listenerMap[type]) {
      getCache(elm).listenerMap[type] = []
    }
    return getCache(elm).listenerMap[type]
  }

  // add / remove event listener.
  const addEventListener = function (elm, type, listener, add) {
    const listeners = getListeners(elm, type)
    const newListeners = []
    for (let i = 0; i < listeners.length; i += 1) {
      if (listeners[i] != listener) {
        newListeners.push(listeners[i])
      }
    }
    if (add) { newListeners.push(listener) }
    getCache(elm).listenerMap[type] = newListeners
    return true
  }

  const CustomEvent = {
    preventDefault() { this._pD = true },
    stopPropagation() { this._sP = true },
    stopImmediatePropagation() { this._sIp = true }
  }

  const trigger = function (elm, type, data) {
    const event = {
      type,
      target: elm,
      currentTarget: null,
      _pD: false,
      _sP: false,
      _sIp: false,
      __proto__: CustomEvent
    }
    for (let e = elm; e != null; e = e.parentNode) {
      if (!hasCache(e)) { continue }
      if (!getCache(e).listenerMap) { continue }
      if (!getCache(e).listenerMap[type]) { continue }
      event.currentTarget = e
      const listeners = getCache(e).listenerMap[type]
      for (let i = 0; i < listeners.length; i += 1) {
        listeners[i].call(e, event, data)
        if (event._sIp) { return }
      }
      if (event._sP) { return }
    }
  }

  const data = function (elm, kv) {
    if (arguments.length == 2) {
      if (typeof kv === 'string') return getData(elm)[kv]
      for (const k in kv) { getData(elm)[k] = kv[k] }
    } else if (arguments.length == 3) {
      getData(elm)[kv] = arguments[2]
    }
    return elm
  }

  const extend = function (o1, o2) {
    for (const k in o2) { o1[k] = o2[k] } return o1
  }

  const each = function (it, callback) {
    if (typeof it.splice === 'function') {
      for (let i = 0; i < it.length; i += 1) { callback(i, it[i]) }
    } else {
      for (const k in it) { callback(k, it[k]) }
    }
  }

  const addClass = function (elm, className, add) {
    const classes = (elm.getAttribute('class') || '').split(/\s+/g)
    let newClasses = ''
    for (let i = 0; i < classes.length; i += 1) {
      if (classes[i] == className) { continue }
      newClasses += ` ${classes[i]}`
    }
    if (add) { newClasses += ` ${className}` }
    elm.setAttribute('class', newClasses)
  }

  const hasClass = function (elm, className) {
    const classes = (elm.getAttribute('class') || '').split(/\s+/g)
    for (let i = 0; i < classes.length; i += 1) {
      if (classes[i] == className) { return true }
    }
    return false
  }

  const matches = function (elm, selector) {
    if (elm.nodeType != 1) {
      return false
    } if (!selector) {
      return true
    }
    const sels = selector.split(/[,\s]+/g)
    for (let i = 0; i < sels.length; i += 1) {
      const sel = sels[i]
      if (sel.substring(0, 1) == '#') {
        throw `not supported:${sel}`
      } else if (sel.substring(0, 1) == '.') {
        if (hasClass(elm, sel.substring(1))) {
          return true
        }
      } else if (elm.tagName.toUpperCase() == sel.toUpperCase()) {
        return true
      }
    }
    return false
  }

  const parser = new window.DOMParser()

  const html = function (html) {
    const doc = parser.parseFromString(
      `<div xmlns="http://www.w3.org/1999/xhtml">${html}</div>`,
      'text/xml',
    ).firstChild
    const elms = []
    while (doc.firstChild) {
      elms.push(doc.firstChild)
      doc.removeChild(doc.firstChild)
    }
    elms.__proto__ = fn
    return elms
  }

  const pxToNum = function (px) {
    if (typeof px !== 'string' || px.length <= 2
        || px.charAt(px.length - 2) != 'p'
        || px.charAt(px.length - 1) != 'x') {
      throw `illegal px:${px}`
    }
    return +px.substring(0, px.length - 2)
  }

  const buildQuery = function (data) {
    let query = ''
    for (const k in data) {
      if (query.length > 0) {
        query += '&'
      }
      query += window.encodeURIComponent(k)
      query += '='
      query += window.encodeURIComponent(data[k])
    }
    return query
  }

  const parseResponse = function () {
    let contentType = this.getResponseHeader('content-type')
    if (contentType != null) {
      contentType = contentType.replace(/\s*;.+$/, '').toLowerCase()
    }

    if (contentType == 'text/xml'
          || contentType == 'application/xml') {
      return parser.parseFromString(this.responseText, 'text/xml')
    } if (contentType == 'text/json'
        || contentType == 'application/json') {
      return JSON.parse(this.responseText)
    }
    return this.response
  }

  // 1. for single element
  var fn = {
    attr(kv) {
      if (arguments.length == 1) {
        if (typeof kv === 'string') return this.getAttribute(kv)
        for (const k in kv) { this.setAttribute(k, kv[k]) }
      } else if (arguments.length == 2) {
        this.setAttribute(kv, arguments[1])
      }
      return this
    },
    prop(kv) {
      if (arguments.length == 1) {
        if (typeof kv === 'string') return this[kv]
        for (const k in kv) { this[k] = kv[k] }
      } else if (arguments.length == 2) {
        this[kv] = arguments[1]
      }
      return this
    },
    css(kv) {
      if (arguments.length == 1) {
        if (typeof kv === 'string') return this.style[kv]
        for (const k in kv) { this.style[k] = kv[k] }
      } else if (arguments.length == 2) {
        this.style[kv] = arguments[1]
      }
      return this
    },
    data(kv) {
      const args = [this]
      for (let i = 0; i < arguments.length; i += 1) {
        args.push(arguments[i])
      }
      return data.apply(null, args)
    },
    val() {
      if (arguments.length == 0) {
        return this.value || ''
      } if (arguments.length == 1) {
        this.value = arguments[0]
      }
      return this
    },
    on(type, listener) {
      const types = type.split(/\s+/g)
      for (let i = 0; i < types.length; i += 1) {
        this.addEventListener(types[i], listener)
        addEventListener(this, types[i], listener, true)
      }
      return this
    },
    off(type, listener) {
      const types = type.split(/\s+/g)
      for (let i = 0; i < types.length; i += 1) {
        this.removeEventListener(types[i], listener)
        addEventListener(this, types[i], listener, false)
      }
      return this
    },
    trigger(type, data) {
      trigger(this, type, data)
      return this
    },
    offset() {
      const off = { left: 0, top: 0 }
      let base = null
      for (var e = this; e.parentNode != null; e = e.parentNode) {
        if (e.offsetParent != null) {
          base = e
          break
        }
      }
      if (base != null) {
        for (var e = base; e.offsetParent != null; e = e.offsetParent) {
          off.left += e.offsetLeft
          off.top += e.offsetTop
        }
      }
      for (var e = this; e.parentNode != null
            && e != document.body; e = e.parentNode) {
        off.left -= e.scrollLeft
        off.top -= e.scrollTop
      }
      return off
    },
    append(elms) {
      if (typeof elms === 'string') {
        elms = html(elms)
      }
      for (let i = 0; i < elms.length; i += 1) {
        this.appendChild(elms[i])
      }
      return this
    },
    prepend(elms) {
      if (typeof elms === 'string') {
        elms = html(elms)
      }
      for (let i = 0; i < elms.length; i += 1) {
        if (this.firstChild) {
          this.insertBefore(elms[i], this.firstChild)
        } else {
          this.appendChild(elms[i])
        }
      }
      return this
    },
    insertBefore(elms) {
      const elm = elms[0]
      elm.parentNode.insertBefore(this, elm)
      return this
    },
    insertAfter(elms) {
      const elm = elms[0]
      if (elm.nextSibling) {
        elm.parentNode.insertBefore(this, elm.nextSibling)
      } else {
        elm.parentNode.appendChild(this)
      }
      return this
    },
    remove() {
      if (this.parentNode) { this.parentNode.removeChild(this) }
      removeCache(this)
      return this
    },
    detach() {
      if (this.parentNode) { this.parentNode.removeChild(this) }
      return this
    },
    parent() {
      return $(this.parentNode)
    },
    closest(selector) {
      for (let e = this; e != null; e = e.parentNode) {
        if (matches(e, selector)) {
          return $(e)
        }
      }
      return $()
    },
    find(selector) {
      const elms = []
      const childNodes = this.querySelectorAll(selector)
      for (let i = 0; i < childNodes.length; i += 1) {
        elms.push(childNodes.item(i))
      }
      elms.__proto__ = fn
      return elms
    },
    children(selector) {
      const elms = []
      const { childNodes } = this
      for (let i = 0; i < childNodes.length; i += 1) {
        if (matches(childNodes.item(i), selector)) {
          elms.push(childNodes.item(i))
        }
      }
      elms.__proto__ = fn
      return elms
    },
    index(selector) {
      return Array.prototype.indexOf.call(
        $(this).parent().children(selector), this,
      )
    },
    clone() { return $(this.cloneNode(true)) },
    focus() { this.focus(); return this },
    select() { this.select(); return this },
    submit() { this.submit(); return this },
    scrollLeft() {
      if (arguments.length == 0) return this.scrollLeft
      this.scrollLeft = arguments[0]; return this
    },
    scrollTop() {
      if (arguments.length == 0) return this.scrollTop
      this.scrollTop = arguments[0]; return this
    },
    html() {
      if (arguments.length == 0) return this.innerHTML
      this.innerHTML = arguments[0]; return this
    },
    text() {
      if (typeof this.textContent !== 'undefined') {
        if (arguments.length == 0) return this.textContent
        this.textContent = arguments[0]; return this
      }
      if (arguments.length == 0) return this.innerText
      this.innerText = arguments[0]; return this
    },
    outerWidth(margin) {
      const w = this.offsetWidth
      if (margin) {
        const cs = window.getComputedStyle(this, null)
        return w + pxToNum(cs.marginLeft) + pxToNum(cs.marginRight)
      }
      return w
    },
    innerWidth() {
      const cs = window.getComputedStyle(this, null)
      return this.offsetWidth
        - pxToNum(cs.borderLeftWidth) - pxToNum(cs.borderRightWidth)
    },
    width() {
      if (this == window) return this.innerWidth
      const cs = window.getComputedStyle(this, null)
      return this.offsetWidth
        - pxToNum(cs.borderLeftWidth) - pxToNum(cs.borderRightWidth)
        - pxToNum(cs.paddingLeft) - pxToNum(cs.paddingRight)
    },
    outerHeight(margin) {
      const h = this.offsetHeight
      if (margin) {
        const cs = window.getComputedStyle(this, null)
        return h + pxToNum(cs.marginTop) + pxToNum(cs.marginBottom)
      }
      return h
    },
    innerHeight() {
      const cs = window.getComputedStyle(this, null)
      return this.offsetHeight
        - pxToNum(cs.borderTopWidth) - pxToNum(cs.borderBottomWidth)
    },
    height() {
      if (this == window) return this.innerHeight
      const cs = window.getComputedStyle(this, null)
      return this.offsetHeight
        - pxToNum(cs.borderTopWidth) - pxToNum(cs.borderBottomWidth)
        - pxToNum(cs.paddingTop) - pxToNum(cs.paddingBottom)
    },
    addClass(className) {
      addClass(this, className, true); return this
    },
    removeClass(className) {
      addClass(this, className, false); return this
    },
    hasClass(className) {
      return hasClass(this, className)
    }
  }

  // 2. to array
  each(fn, (name, func) => {
    fn[name] = function () {
      let newRet = null
      for (let i = 0; i < this.length; i += 1) {
        const elm = this[i]
        const ret = func.apply(elm, arguments)
        if (elm !== ret) {
          if (ret != null && ret.__proto__ == fn) {
            if (newRet == null) { newRet = [] }
            newRet = newRet.concat(ret)
          } else {
            return ret
          }
        }
      }
      if (newRet != null) {
        newRet.__proto__ = fn
        return newRet
      }
      return this
    }
  })

  // 3. for array
  fn = extend(fn, {
    each(callback) {
      for (let i = 0; i < this.length; i += 1) {
        callback.call(this[i], i)
      }
      return this
    },
    first() {
      return $(this.length > 0 ? this[0] : null)
    },
    last() {
      return $(this.length > 0 ? this[this.length - 1] : null)
    }
  })

  var $ = function (target) {
    if (typeof target === 'function') {
      // ready
      return $(document).on('DOMContentLoaded', target)
    } if (typeof target === 'string') {
      if (target.charAt(0) == '<') {
        // dom creation
        return html(target)
      }

      // query
      const childNodes = document.querySelectorAll(target)
      var elms = []
      for (let i = 0; i < childNodes.length; i += 1) {
        elms.push(childNodes.item(i))
      }
      elms.__proto__ = fn
      return elms
    } if (typeof target === 'object' && target != null) {
      if (target.__proto__ == fn) {
        return target
      }
      var elms = []
      elms.push(target)
      elms.__proto__ = fn
      return elms
    }

    var elms = []
    elms.__proto__ = fn
    return elms
  }

  return extend($, {
    fn,
    extend,
    each,
    data
  })
}())

export const controller = (function () {
  const id = 'controller'
  return function ($ui, controller) {
    if (arguments.length == 1) {
      return simcir.$.data($ui[0], id)
    } if (arguments.length == 2) {
      simcir.$.data($ui[0], id, controller)
    }
  }
}())

export default function (findElem, $store, custom_devices, component) {
  !(function ($s) {
    const { $ } = $s

    const createSVGElement = function (tagName) {
      return $(document.createElementNS(
        'http://www.w3.org/2000/svg', tagName,
      ))
    }

    const createSVG = function (w, h) {
      return createSVGElement('svg').attr({
        version: '1.1',
        width: w,
        height: h,
        viewBox: `0 0 ${w} ${h}`
      })
    }

    const graphics = function ($target) {
      const attr = {}
      let buf = ''
      const moveTo = function (x, y) {
        buf += ` M ${x} ${y}`
      }
      const lineTo = function (x, y) {
        buf += ` L ${x} ${y}`
      }
      const curveTo = function (x1, y1, x, y) {
        buf += ` Q ${x1} ${y1} ${x} ${y}`
      }
      const closePath = function (close) {
        if (close) {
          // really close path.
          buf += ' Z'
        }
        $target.append(createSVGElement('path')
          .attr('d', buf).attr(attr))
        buf = ''
      }
      const drawRect = function (x, y, width, height) {
        $target.append(createSVGElement('rect')
          .attr({
            x, y, width, height
          }).attr(attr))
      }
      const drawCircle = function (x, y, r) {
        $target.append(createSVGElement('circle')
          .attr({ cx: x, cy: y, r }).attr(attr))
      }
      return {
        attr,
        moveTo,
        lineTo,
        curveTo,
        closePath,
        drawRect,
        drawCircle
      }
    }

    const transform = (function () {
      const attrX = 'simcir-transform-x'
      const attrY = 'simcir-transform-y'
      const attrRotate = 'simcir-transform-rotate'
      const num = function ($o, k) {
        const v = $o.attr(k)
        return v ? +v : 0
      }
      return function ($o, x, y, rotate) {
        if (arguments.length >= 3) {
          let transform = `translate(${x} ${y})`
          if (rotate) {
            transform += ` rotate(${rotate})`
          }
          $o.attr('transform', transform)
          $o.attr(attrX, x)
          $o.attr(attrY, y)
          $o.attr(attrRotate, rotate)
        } else if (arguments.length == 1) {
          return {
            x: num($o, attrX),
            y: num($o, attrY),
            rotate: num($o, attrRotate)
          }
        }
      }
    }())

    const offset = function ($o) {
      let x = 0
      let y = 0
      while ($o[0].nodeName != 'svg') {
        const pos = transform($o)
        x += pos.x
        y += pos.y
        $o = $o.parent()
      }
      return { x, y }
    }

    const enableEvents = function ($o, enable) {
      $o.css('pointer-events', enable ? 'visiblePainted' : 'none')
    }

    const disableSelection = function ($o) {
      $o.each(function () {
        this.onselectstart = function () { return false }
      }).css('-webkit-user-select', 'none')
    }

    // const controller = (function () {
    //   const id = 'controller'
    //   return function ($ui, controller) {
    //     if (arguments.length == 1) {
    //       return $.data($ui[0], id)
    //     } if (arguments.length == 2) {
    //       $.data($ui[0], id, controller)
    //     }
    //   }
    // }())

    const eventQueue = (function () {
      const delay = 50 // ms
      const limit = 40 // ms
      let _queue = null
      const postEvent = function (event) {
        if (_queue == null) {
          _queue = []
        }
        _queue.push(event)
      }
      const dispatchEvent = function () {
        const queue = _queue
        _queue = null
        while (queue.length > 0) {
          const e = queue.shift()
          e.target.trigger(e.type)
        }
      }
      const getTime = function () {
        return new Date().getTime()
      }
      var timerHandler = function () {
        const start = getTime()
        while (_queue != null && getTime() - start < limit) {
          dispatchEvent()
        }
        window.setTimeout(timerHandler,
          Math.max(delay - limit, delay - (getTime() - start)))
      }
      timerHandler()
      return {
        postEvent
      }
    }())

    const unit = 16
    const fontSize = 12

    const createLabel = function (text) {
      return createSVGElement('text')
        .text(text)
        .css('font-size', `${fontSize}px`)
    }

    const createProperties = function (text) {
      return createSVGElement('text')
        .text(text)
        .css('font-size', `${fontSize}px`)
    }

    const createNode = function (type, label, description, headless) {
      const $node = createSVGElement('g')
        .attr('simcir-node-type', type)
      if (!headless) {
        $node.attr('class', 'simcir-node')
      }
      const node = createNodeController({
        $ui: $node,
        type,
        label,
        description,
        headless
      })
      if (type == 'in') {
        controller($node, createInputNodeController(node))
      } else if (type == 'out') {
        controller($node, createOutputNodeController(node))
      } else {
        throw `unknown type:${type}`
      }
      return $node
    }

    const isActiveNode = function ($o) {
      return $o.closest('.simcir-node').length == 1
        && $o.closest('.simcir-toolbox').length == 0
    }

    var createNodeController = function (node) {
      let _value = null
      const setValue = function (value, force) {
        if (_value === value && !force) {
          return
        }
        _value = value
        eventQueue.postEvent({ target: node.$ui, type: 'nodeValueChange' })
      }
      const getValue = function () {
        return _value
      }

      if (!node.headless) {
        node.$ui.attr('class', `simcir-node simcir-node-type-${node.type}`)

        const $circle = createSVGElement('circle')
          .attr({ cx: 0, cy: 0, r: 4 })
        node.$ui.on('mouseover', (event) => {
          if (isActiveNode(node.$ui)) {
            node.$ui.addClass('simcir-node-hover')
          }
        })
        node.$ui.on('mouseout', (event) => {
          if (isActiveNode(node.$ui)) {
            node.$ui.removeClass('simcir-node-hover')
          }
        })
        node.$ui.append($circle)
        const appendLabel = function (text, align) {
          const $label = createLabel(text)
            .attr('class', 'simcir-node-label')
          enableEvents($label, false)
          if (align == 'right') {
            $label.attr('text-anchor', 'start')
              .attr('x', 6)
              .attr('y', fontSize / 2)
          } else if (align == 'left') {
            $label.attr('text-anchor', 'end')
              .attr('x', -6)
              .attr('y', fontSize / 2)
          }
          node.$ui.append($label)
        }
        if (node.label) {
          if (node.type == 'in') {
            appendLabel(node.label, 'right')
          } else if (node.type == 'out') {
            appendLabel(node.label, 'left')
          }
        }
        if (node.description) {
          if (node.type == 'in') {
            appendLabel(node.description, 'left')
          } else if (node.type == 'out') {
            appendLabel(node.description, 'right')
          }
        }
        node.$ui.on('nodeValueChange', (event) => {
          if (_value != null) {
            node.$ui.addClass('simcir-node-hot')
          } else {
            node.$ui.removeClass('simcir-node-hot')
          }
        })
      }

      return $.extend(node, {
        setValue,
        getValue
      })
    }

    var createInputNodeController = function (node) {
      let output = null
      const setOutput = function (outNode) {
        output = outNode
      }
      const getOutput = function () {
        return output
      }
      return $.extend(node, {
        setOutput,
        getOutput
      })
    }

    var createOutputNodeController = function (node) {
      let inputs = []
      const super_setValue = node.setValue
      const setValue = function (value) {
        super_setValue(value)
        for (let i = 0; i < inputs.length; i += 1) {
          inputs[i].setValue(value)
        }
      }
      const connectTo = function (inNode) {
        // console.log('connectTo')
        // console.log(inNode)
        if (inNode.getOutput() != null) {
          inNode.getOutput().disconnectFrom(inNode)
        }
        // console.log(inNode, node);
        inNode.setOutput(node)
        inputs.push(inNode)
        inNode.setValue(node.getValue(), true)
      }
      const disconnectFrom = function (inNode) {
        if (inNode.getOutput() != node) {
          throw 'not connected.'
        }
        inNode.setOutput(null)
        inNode.setValue(null, true)
        inputs = inputs.filter(v => v != inNode)
      }
      const getInputs = function () {
        return inputs
      }
      return $.extend(node, {
        setValue,
        getInputs,
        connectTo,
        disconnectFrom
      })
    }

    const createDevice = function (deviceDef, headless, scope) {
      headless = headless || false
      scope = scope || null
      const $dev = createSVGElement('g')
      if (!headless) {
        $dev.attr('class', 'simcir-device')
      }
      // console.log(deviceDef);
      controller($dev, createDeviceController(
        {
          $ui: $dev,
          deviceDef,
          headless,
          scope,
          doc: null
        },
      ))
      const factory = factories[deviceDef.type]
      if (factory) {
        factory(controller($dev))
      }
      if (!headless) {
        controller($dev).createUI()
      }
      return $dev
    }

    var createDeviceController = function (device) {
      const inputs = []
      const outputs = []
      const addInput = function (label, description) {
        const $node = createNode('in', label, description, device.headless)
        $node.on('nodeValueChange', (event) => {
          device.$ui.trigger('inputValueChange')
        })
        if (!device.headless) {
          device.$ui.append($node)
        }
        const node = controller($node)
        inputs.push(node)
        return node
      }
      const addOutput = function (label, description) {
        const $node = createNode('out', label, description, device.headless)
        if (!device.headless) {
          device.$ui.append($node)
        }
        const node = controller($node)
        outputs.push(node)
        return node
      }
      const getInputs = function () {
        return inputs
      }
      const getOutputs = function () {
        return outputs
      }
      const disconnectAll = function () {
        $.each(getInputs(), (i, inNode) => {
          const outNode = inNode.getOutput()
          if (outNode != null) {
            outNode.disconnectFrom(inNode)
          }
        })
        $.each(getOutputs(), (i, outNode) => {
          $.each(outNode.getInputs(), (i, inNode) => {
            outNode.disconnectFrom(inNode)
          })
        })
      }
      device.$ui.on('dispose', () => {
        $.each(getInputs(), (i, inNode) => {
          inNode.$ui.remove()
        })
        $.each(getOutputs(), (i, outNode) => {
          outNode.$ui.remove()
        })
        device.$ui.remove()
      })

      let selected = false
      const setSelected = function (value) {
        selected = value
        device.$ui.trigger('deviceSelect')
      }
      const isSelected = function () {
        return selected
      }

      let { label, properties } = device.deviceDef
      // properties.emails = properties.emails.split(',')
      // console.log(properties);
      const defaultLabel = device.deviceDef.type
      if (typeof label === 'undefined') {
        label = defaultLabel
      }
      const setLabel = function (value) {
        value = value.replace(/^\s+|\s+$/g, '')
        label = value || defaultLabel
        device.$ui.trigger('deviceLabelChange')
      }
      const getLabel = function () {
        return label
      }

      const setProperties = (value, key) => {
        // console.log(key, value)
        if (key === 'emails') {
          if (value) {
            properties[key] = value.split(',')
          } else {
            properties[key] = []
          }
        } else {
          properties[key] = value
        }
        // device.$ui.trigger('devicePropertiesChange')
      }
      const getProperties = () => {
        return `${properties}`
      }

      const getSize = function () {
        const nodes = Math.max(device.getInputs().length,
          device.getOutputs().length)
        return {
          width: unit * 2,
          height: unit * Math.max(2, device.halfPitch
            ? (nodes + 1) / 1.5 : nodes)
        }
      }

      const layoutUI = function () {
        const size = device.getSize()
        const w = size.width
        const h = size.height

        device.$ui.children('.simcir-device-body')
          .attr({
            x: 0, y: 0, width: w, height: h
          })

        const pitch = device.halfPitch ? unit / 1.5 : unit
        const layoutNodes = function (nodes, x) {
          const offset = (h - pitch * (nodes.length - 1)) / 2
          $.each(nodes, (i, node) => {
            transform(node.$ui, x, pitch * i + offset)
          })
        }
        layoutNodes(getInputs(), 0)
        layoutNodes(getOutputs(), w)

        device.$ui.children('.simcir-device-label')
          .attr({ x: w / 2, y: h + fontSize })
      }

      const createUI = function () {
        device.$ui.attr('class', 'simcir-device')
        device.$ui.on('deviceSelect', function () {
          if (selected) {
            $(this).addClass('simcir-device-selected')
          } else {
            $(this).removeClass('simcir-device-selected')
          }
        })

        const $body = createSVGElement('rect')
          .attr('class', 'simcir-device-body')
          .attr('rx', 2).attr('ry', 2)
        device.$ui.prepend($body)

        const $label = createLabel(label)
          .attr('class', 'simcir-device-label')
          .attr('text-anchor', 'middle')
        device.$ui.on('deviceLabelChange', () => {
          $label.text(getLabel())
        })

        const $properties = createProperties(properties)
          .attr('class', 'simcir-device-label')
          .attr('text-anchor', 'middle')
        device.$ui.on('devicePropertiesChange', () => {
          $properties.text(getProperties())
        })

        const label_dblClickHandler = function (event) {
          event.preventDefault()
          event.stopPropagation()
          const $workspace = $(event.target).closest('.simcir-workspace')
          if (!controller($workspace).data().editable) {
            return
          }
          const title = 'Enter device name '
          const $labelEditor = $('<input type="text"/>')
            .addClass('simcir-label-editor')
            .val($label.text())
            .on('keydown', function (event) {
              if (event.keyCode == 13) {
                // ENTER
                setLabel($(this).val())
                $dlg.remove()
              } else if (event.keyCode == 27) {
                // ESC
                $dlg.remove()
              }
            })

          const $propertiesEditor = Object.entries(properties)
            .flatMap(([key, value]) => {
              // console.log(key, value);
              return [
                $(`<p style="margin-top: 8px">${key}</p>`),
                $(`<input style="display: block; margin-top: 5px;" data-name="${key}" type="text"/>`)
                  .addClass('simcir-label-editor')
                  .val(value)
                  .on('keydown', function (event) {
                    if (event.keyCode == 13) {
                      // ENTER
                      setProperties($(this).val(), $(this)[0].dataset.name)
                      $dlg.remove()
                    } else if (event.keyCode == 27) {
                      // ESC
                      // setProperties($(this).val())
                      $dlg.remove()
                    }
                  }),
                ]
            })
            .flat()
          console.log($propertiesEditor)
          const $placeHolder = $('<div></div>')
            .append($labelEditor)
            .append($propertiesEditor)
          var $dlg = showDialog(title, $placeHolder)
          $labelEditor.focus()
        }

        device.$ui.on('deviceAdd', (event) => {
          $label.on('dblclick', label_dblClickHandler)
        })
        device.$ui.on('deviceRemove', (event) => {
          $label.off('dblclick', label_dblClickHandler)
        })
        device.$ui.append($label)

        layoutUI()
      }

      const getState = function () { return null }

      return $.extend(device, {
        addInput,
        addOutput,
        getInputs,
        getOutputs,
        disconnectAll,
        setSelected,
        isSelected,
        getLabel,
        getProperties,
        halfPitch: false,
        getSize,
        createUI,
        layoutUI,
        getState
      })
    }

    const createConnector = function (x1, y1, x2, y2) {
      return createSVGElement('path')
        .attr('d', `M ${x1} ${y1} L ${x2} ${y2}`)
        .attr('class', 'simcir-connector')
    }

    const connect = function ($node1, $node2) {
      const type1 = $node1.attr('simcir-node-type')
      const type2 = $node2.attr('simcir-node-type')
      // console.log(controller($node1), controller($node2))
      if (type1 == 'in' && type2 == 'out') {
        controller($node2).connectTo(controller($node1))
      } else if (type1 == 'out' && type2 == 'in') {
        controller($node1).connectTo(controller($node2))
      }
    }

    const buildCircuit = function (data, headless, scope) {
      const $devices = []
      const $devMap = {}
      const getNode = function (path) {
        if (!path.match(/^(\w+)\.(in|out)([0-9]+)$/g)) {
          throw `unknown path:${path}`
        }
        const devId = RegExp.$1
        const type = RegExp.$2
        const index = +RegExp.$3
        return (type == 'in')
          ? controller($devMap[devId]).getInputs()[index]
          : controller($devMap[devId]).getOutputs()[index]
      }
      $.each(data.devices, (i, deviceDef) => {
        const $dev = createDevice(deviceDef, headless, scope)
        transform($dev, deviceDef.x, deviceDef.y)
        $devices.push($dev)
        $devMap[deviceDef.id] = $dev
      })
      $.each(data.connectors, (i, conn) => {
        const nodeFrom = getNode(conn.from)
        const nodeTo = getNode(conn.to)
        if (nodeFrom && nodeTo) {
          connect(nodeFrom.$ui, nodeTo.$ui)
        }
      })
      return $devices
    }

    const dialogManager = (function () {
      let dialogs = []
      const updateDialogs = function ($dlg, remove) {
        const newDialogs = []
        $.each(dialogs, (i) => {
          if (dialogs[i] != $dlg) {
            newDialogs.push(dialogs[i])
          }
        })
        if (!remove) {
          newDialogs.push($dlg)
        }
        // renumber z-index
        $.each(newDialogs, (i) => {
          newDialogs[i].css('z-index', `${i + 1}`)
        })
        dialogs = newDialogs
      }
      return {
        add($dlg) {
          updateDialogs($dlg)
        },
        remove($dlg) {
          updateDialogs($dlg, true)
        },
        toFront($dlg) {
          updateDialogs($dlg)
        }
      }
    }())

    var showDialog = function (title, $content) {
      const $closeButton = (function () {
        const r = 16
        const pad = 4
        const $btn = createSVG(r, r)
          .attr('class', 'simcir-dialog-close-button')
        const g = graphics($btn)
        g.drawRect(0, 0, r, r)
        g.attr.class = 'simcir-dialog-close-button-symbol'
        g.moveTo(pad, pad)
        g.lineTo(r - pad, r - pad)
        g.closePath()
        g.moveTo(r - pad, pad)
        g.lineTo(pad, r - pad)
        g.closePath()
        return $btn
      }())
      const $title = $('<div></div>')
        .addClass('simcir-dialog-title')
        .text(title)
        .css('cursor', 'default')
        .on('mousedown', (event) => {
          event.preventDefault()
        })
      const $dlg = $('<div></div>')
        .addClass('simcir-dialog')
        .css({ position: 'absolute' })
        .append($title.css('float', 'left'))
        .append($closeButton.css('float', 'right'))
        .append($('<br/>').css('clear', 'both'))
        .append($content)
      // console.log($content);
      $('BODY').append($dlg)
      dialogManager.add($dlg)
      let dragPoint = null
      const dlg_mouseDownHandler = function (event) {
        if (!$(event.target).hasClass('simcir-dialog')
            && !$(event.target).hasClass('simcir-dialog-title')) {
          return
        }
        event.preventDefault()
        dialogManager.toFront($dlg)
        const off = $dlg.offset()
        dragPoint = {
          x: event.pageX - off.left,
          y: event.pageY - off.top
        }
        $(document).on('mousemove', dlg_mouseMoveHandler)
        $(document).on('mouseup', dlg_mouseUpHandler)
      }
      var dlg_mouseMoveHandler = function (event) {
        moveTo(
          event.pageX - dragPoint.x,
          event.pageY - dragPoint.y,
        )
      }
      var dlg_mouseUpHandler = function (event) {
        $(document).off('mousemove', dlg_mouseMoveHandler)
        $(document).off('mouseup', dlg_mouseUpHandler)
      }
      $dlg.on('mousedown', dlg_mouseDownHandler)
      $closeButton.on('mousedown', () => {
        $dlg.trigger('close')
        $dlg.remove()
        dialogManager.remove($dlg)
      })
      const w = $dlg.width()
      const h = $dlg.height()
      const cw = $(window).width()
      const ch = $(window).height()
      const getProp = function (id) {
        return $('HTML')[id]() || $('BODY')[id]()
      }
      const x = (cw - w) / 2 + getProp('scrollLeft')
      const y = (ch - h) / 2 + getProp('scrollTop')
      var moveTo = function (x, y) {
        $dlg.css({ left: `${x}px`, top: `${y}px` })
      }
      moveTo(x, y)
      return $dlg
    }

    const createDeviceRefFactory = function (data) {
      return function (device) {
        const $devs = buildCircuit(data, true, {})
        const $ports = []
        $.each($devs, (i, $dev) => {
          const { deviceDef } = controller($dev)
          // console.log(deviceDef);
          if (deviceDef.type == 'In' || deviceDef.type == 'Out') {
            $ports.push($dev)
          }
        })
        $ports.sort(($p1, $p2) => {
          // const x1 = controller($p1).deviceDef.x
          // const y1 = controller($p1).deviceDef.y
          // const x2 = controller($p2).deviceDef.x
          // const y2 = controller($p2).deviceDef.y
          // if (x1 == x2) {
          //   return (y1 < y2) ? -1 : 1
          // }
          // return (x1 < x2) ? -1 : 1
          const label1 = controller($p1).deviceDef.label
          const label2 = controller($p2).deviceDef.label
          return label1 > label2 ? 1 : -1
        })
        const getDesc = function (port) {
          return port ? port.description : ''
        }
        $.each($ports, (i, $port) => {
          const port = controller($port)
          const portDef = port.deviceDef
          let inPort
          let outPort
          if (portDef.type == 'In') {
            outPort = port.getOutputs()[0]
            inPort = device.addInput(portDef.label,
              getDesc(outPort.getInputs()[0]))
            // force disconnect test devices that connected to In-port
            const inNode = port.getInputs()[0]
            if (inNode.getOutput() != null) {
              inNode.getOutput().disconnectFrom(inNode)
            }
          } else if (portDef.type == 'Out') {
            inPort = port.getInputs()[0]
            outPort = device.addOutput(portDef.label,
              getDesc(inPort.getOutput()))
            // force disconnect test devices that connected to Out-port
            const outNode = port.getOutputs()[0]
            $.each(outNode.getInputs(), (i, inNode) => {
              if (inNode.getOutput() != null) {
                inNode.getOutput().disconnectFrom(inNode)
              }
            })
          }
          inPort.$ui.on('nodeValueChange', () => {
            outPort.setValue(inPort.getValue())
          })
        })
        const super_getSize = device.getSize
        device.getSize = function () {
          const size = super_getSize()
          return { width: unit * 4, height: size.height }
        }
        device.$ui.on('dispose', () => {
          $.each($devs, (i, $dev) => {
            $dev.trigger('dispose')
          })
        })
        device.$ui.on('dblclick', (event) => {
          // open library,
          event.preventDefault()
          event.stopPropagation()
          showDialog(device.deviceDef.label || device.deviceDef.type,
            setupSimcir($('<div></div>'), data)).on('close', function () {
            $(this).find('.simcir-workspace').trigger('dispose')
          })
        })
      }
    }

    const createCustomLayoutDeviceRefFactory = function (data) {
      return function (device) {
        const $devs = buildCircuit(data, true, {})
        const $ports = []
        const intfs = []
        $.each($devs, (i, $dev) => {
          const { deviceDef } = controller($dev)
          console.log(deviceDef);
          if (deviceDef.type == 'In' || deviceDef.type == 'Out') {
            $ports.push($dev)
          }
        })
        const getDesc = function (port) {
          return port ? port.description : ''
        }
        $.each($ports, (i, $port) => {
          const port = controller($port)
          const portDef = port.deviceDef
          let inPort
          let outPort
          if (portDef.type == 'In') {
            outPort = port.getOutputs()[0]
            inPort = device.addInput()
            intfs.push({
              node: inPort,
              label: portDef.label,
              desc: getDesc(outPort.getInputs()[0])
            })
            // force disconnect test devices that connected to In-port
            const inNode = port.getInputs()[0]
            if (inNode.getOutput() != null) {
              inNode.getOutput().disconnectFrom(inNode)
            }
          } else if (portDef.type == 'Out') {
            inPort = port.getInputs()[0]
            outPort = device.addOutput()
            intfs.push({
              node: outPort,
              label: portDef.label,
              desc: getDesc(inPort.getOutput())
            })
            // force disconnect test devices that connected to Out-port
            const outNode = port.getOutputs()[0]
            $.each(outNode.getInputs(), (i, inNode) => {
              if (inNode.getOutput() != null) {
                inNode.getOutput().disconnectFrom(inNode)
              }
            })
          }
          inPort.$ui.on('nodeValueChange', () => {
            outPort.setValue(inPort.getValue())
          })
        })
        const { layout } = data
        let { cols } = layout
        let { rows } = layout
        rows = ~~((Math.max(1, rows) + 1) / 2) * 2
        cols = ~~((Math.max(1, cols) + 1) / 2) * 2
        const updateIntf = function (intf, x, y, align) {
          transform(intf.node.$ui, x, y)
          if (!intf.$label) {
            intf.$label = createLabel(intf.label)
              .attr('class', 'simcir-node-label')
            enableEvents(intf.$label, false)
            intf.node.$ui.append(intf.$label)
          }
          if (align == 'right') {
            intf.$label.attr('text-anchor', 'start')
              .attr('x', 6)
              .attr('y', fontSize / 2)
          } else if (align == 'left') {
            intf.$label.attr('text-anchor', 'end')
              .attr('x', -6)
              .attr('y', fontSize / 2)
          } else if (align == 'top') {
            intf.$label.attr('text-anchor', 'middle')
              .attr('x', 0)
              .attr('y', -6)
          } else if (align == 'bottom') {
            intf.$label.attr('text-anchor', 'middle')
              .attr('x', 0)
              .attr('y', fontSize + 6)
          }
        }
        const doLayout = function () {
          const x = 0
          const y = 0
          const w = unit * cols / 2
          const h = unit * rows / 2
          device.$ui.children('.simcir-device-label')
            .attr({ y: y + h + fontSize })
          device.$ui.children('.simcir-device-body')
            .attr({
              x, y, width: w, height: h
            })
          $.each(intfs, (i, intf) => {
            if (layout.nodes[intf.label]
                && layout.nodes[intf.label].match(/^([TBLR])([0-9]+)$/)) {
              const off = +RegExp.$2 * unit / 2
              switch (RegExp.$1) {
                case 'T': updateIntf(intf, x + off, y, 'bottom'); break
                case 'B': updateIntf(intf, x + off, y + h, 'top'); break
                case 'L': updateIntf(intf, x, y + off, 'right'); break
                case 'R': updateIntf(intf, x + w, y + off, 'left'); break
              }
            } else {
              transform(intf.node.$ui, 0, 0)
            }
          })
        }
        device.getSize = function () {
          return { width: unit * cols / 2, height: unit * rows / 2 }
        }
        device.$ui.on('dispose', () => {
          $.each($devs, (i, $dev) => {
            $dev.trigger('dispose')
          })
        })
        if (data.layout.hideLabelOnWorkspace) {
          device.$ui.on('deviceAdd', () => {
            device.$ui.children('.simcir-device-label').css('display', 'none')
          }).on('deviceRemove', () => {
            device.$ui.children('.simcir-device-label').css('display', '')
          })
        }
        device.$ui.on('dblclick', (event) => {
          // open library,
          event.preventDefault()
          event.stopPropagation()
          showDialog(device.deviceDef.label || device.deviceDef.type,
            setupSimcir($('<div></div>'), data)).on('close', function () {
            $(this).find('.simcir-workspace').trigger('dispose')
          })
        })
        const super_createUI = device.createUI
        device.createUI = function () {
          super_createUI()
          doLayout()
        }
      }
    }

    var factories = {}
    const defaultToolbox = []
    const registerDevice = function (device, factory) {
      if (typeof factory === 'object') {
        if (typeof factory.layout === 'object') {
          factory = createCustomLayoutDeviceRefFactory(factory)
        } else {
          factory = createDeviceRefFactory(factory)
        }
      }
      const {dname, jdata, label} = device
      factories[dname] = factory
      // if (!deprecated) {
      //   defaultToolbox.push({ type })
      // }
      // console.log(jdata)
      defaultToolbox.push({
        type: dname,
        properties: jdata,
        label
      })
    }

    const createScrollbar = function () {
      // vertical only.
      let _value = 0
      let _min = 0
      let _max = 0
      let _barSize = 0
      let _width = 0
      let _height = 0

      const $body = createSVGElement('rect')
      const $bar = createSVGElement('g')
        .append(createSVGElement('rect'))
        .attr('class', 'simcir-scrollbar-bar')
      const $scrollbar = createSVGElement('g')
        .attr('class', 'simcir-scrollbar')
        .append($body).append($bar)
        .on('unitup', (event) => {
          setValue(_value - unit * 2)
        })
        .on('unitdown', (event) => {
          setValue(_value + unit * 2)
        })
        .on('rollup', (event) => {
          setValue(_value - _barSize)
        })
        .on('rolldown', (event) => {
          setValue(_value + _barSize)
        })

      let dragPoint = null
      const bar_mouseDownHandler = function (event) {
        event.preventDefault()
        event.stopPropagation()
        const pos = transform($bar)
        dragPoint = {
          x: event.pageX - pos.x,
          y: event.pageY - pos.y
        }
        $(document).on('mousemove', bar_mouseMoveHandler)
        $(document).on('mouseup', bar_mouseUpHandler)
      }
      var bar_mouseMoveHandler = function (event) {
        calc((unitSize) => {
          setValue((event.pageY - dragPoint.y) / unitSize)
        })
      }
      var bar_mouseUpHandler = function (event) {
        $(document).off('mousemove', bar_mouseMoveHandler)
        $(document).off('mouseup', bar_mouseUpHandler)
      }
      $bar.on('mousedown', bar_mouseDownHandler)
      const body_mouseDownHandler = function (event) {
        event.preventDefault()
        event.stopPropagation()
        const off = $scrollbar.parent('svg').offset()
        const pos = transform($scrollbar)
        const y = event.pageY - off.top - pos.y
        const barPos = transform($bar)
        if (y < barPos.y) {
          $scrollbar.trigger('rollup')
        } else {
          $scrollbar.trigger('rolldown')
        }
      }
      $body.on('mousedown', body_mouseDownHandler)

      const setSize = function (width, height) {
        _width = width
        _height = height
        layout()
      }
      var layout = function () {
        $body.attr({
          x: 0, y: 0, width: _width, height: _height
        })

        const visible = _max - _min > _barSize
        $bar.css('display', visible ? 'inline' : 'none')
        if (!visible) {
          return
        }
        calc((unitSize) => {
          $bar.children('rect')
            .attr({
              x: 0, y: 0, width: _width, height: _barSize * unitSize
            })
          transform($bar, 0, _value * unitSize)
        })
      }
      var calc = function (f) {
        f(_height / (_max - _min))
      }
      var setValue = function (value) {
        setValues(value, _min, _max, _barSize)
      }
      var setValues = function (value, min, max, barSize) {
        value = Math.max(min, Math.min(value, max - barSize))
        const changed = (value != _value)
        _value = value
        _min = min
        _max = max
        _barSize = barSize
        layout()
        if (changed) {
          $scrollbar.trigger('scrollValueChange')
        }
      }
      const getValue = function () {
        return _value
      }
      controller($scrollbar, {
        setSize,
        setValues,
        getValue
      })
      return $scrollbar
    }

    const getUniqueId = (function () {
      let uniqueIdCount = 0
      return function () {
        return `simcir-id${uniqueIdCount++}`
      }
    }())

    const createWorkspace = function (data) {
      data = $.extend({
        width: 400,
        height: 200,
        showToolbox: true,
        editable: true,
        toolbox: defaultToolbox,
        devices: [],
        connectors: []
      }, {
        ...data,
        toolbox: defaultToolbox
      })

      const scope = {}

      const workspaceWidth = data.width
      const workspaceHeight = data.height
      const barWidth = unit
      const toolboxWidth = data.showToolbox ? unit * 12 + barWidth : 0

      let connectorsValid = true
      const connectorsValidator = function () {
        if (!connectorsValid) {
          updateConnectors()
          connectorsValid = true
        }
      }

      var $workspace = createSVG(
        workspaceWidth, workspaceHeight,
      )
        .attr('class', 'simcir-workspace')
        .on('nodeValueChange', (event) => {
          // console.log('connect')
          connectorsValid = false
          window.setTimeout(connectorsValidator, 0)
        })
        .on('dispose', function () {
          $(this).find('.simcir-device').trigger('dispose')
          $toolboxPane.remove()
          $workspace.remove()
        })

      disableSelection($workspace)

      const $defs = createSVGElement('defs')
      $workspace.append($defs)

      !(function () {
        // fill with pin hole pattern.
        const patId = getUniqueId()
        const pitch = unit / 2
        const w = workspaceWidth - toolboxWidth
        const h = workspaceHeight

        $defs.append(createSVGElement('pattern')
          .attr({
            id: patId,
            x: 0,
            y: 0,
            width: pitch / w,
            height: pitch / h
          }).append(
            createSVGElement('rect').attr('class', 'simcir-pin-hole')
              .attr({
                x: 0, y: 0, width: 1, height: 1
              }),
          ))

        $workspace.append(createSVGElement('rect')
          .attr({
            x: toolboxWidth, y: 0, width: w, height: h
          })
          .css({ fill: `url(#${patId})` }))
      }())

      const $toolboxDevicePane = createSVGElement('g')
      const $scrollbar = createScrollbar()
      $scrollbar.on('scrollValueChange', (event) => {
        transform($toolboxDevicePane, 0,
          -controller($scrollbar).getValue())
      })
      controller($scrollbar).setSize(barWidth, workspaceHeight)
      transform($scrollbar, toolboxWidth - barWidth, 0)
      var $toolboxPane = createSVGElement('g')
        .attr('class', 'simcir-toolbox')
        .append(createSVGElement('rect')
          .attr({
            x: 0,
            y: 0,
            width: toolboxWidth,
            height: workspaceHeight
          }))
        .append($toolboxDevicePane)
        .append($scrollbar)
        .on('wheel', (event) => {
          event.preventDefault()
          const oe = event.originalEvent || event
          if (oe.deltaY < 0) {
            $scrollbar.trigger('unitup')
          } else if (oe.deltaY > 0) {
            $scrollbar.trigger('unitdown')
          }
        })

      const $devicePane = createSVGElement('g')
      transform($devicePane, toolboxWidth, 0)
      const $connectorPane = createSVGElement('g')
      const $temporaryPane = createSVGElement('g')

      enableEvents($connectorPane, false)
      enableEvents($temporaryPane, false)

      if (data.showToolbox) {
        $workspace.append($toolboxPane)
      }
      $workspace.append($devicePane)
      $workspace.append($connectorPane)
      $workspace.append($temporaryPane)

      const setIdDevice = ($dev, newId) => {
        let devIdCount = 0
        $devicePane.children('.simcir-device').each(function () {
          // const $dev = $(this)
          const device = controller($dev)
          // const devId = `dev${devIdCount++}`
          const unicId = cryptoRandomString({length: 8, characters: 'abcdefghijklmnopqrstuvwxyz'})
          // console.log(device.deviceDef.id)
          // const devId = device.deviceDef.id || unicId
          const devId = newId ? unicId : device.deviceDef.id || unicId
          device.id = devId
          device.deviceDef.id = devId
          device.deviceDef.label = device.getLabel()
          // console.log(device.id);
          $.each(device.getInputs(), (i, node) => {
            node.id = `${device.id}.in${i}`
          })
          $.each(device.getOutputs(), (i, node) => {
            // console.log(node)
            node.id = `${device.id}.out${i}`
          })
        })
      }

      const addDevice = function ($dev, newId = false) {
        // console.log('device')
        $devicePane.append($dev)
        setIdDevice($dev, newId)
        // custom events
        controller($dev).$ui.on('click', () => {
          document.dispatchEvent(new CustomEvent('getDeviceData', {
            detail: {
              device_id: controller($dev).deviceDef.id
            }
          }))
        })
        controller($dev).$ui.on('mouseout', () => {
          document.dispatchEvent(new CustomEvent('removeDeviceData'))
        })
        $dev.trigger('deviceAdd')
      }

      const removeDevice = function ($dev) {
        $dev.trigger('deviceRemove')
        // before remove, disconnect all
        // console.log(controller($dev))
        controller($dev).disconnectAll()
        $dev.trigger('dispose')
        updateConnectors()
      }

      const disconnect = function ($inNode) {
        const inNode = controller($inNode)
        if (inNode.getOutput() != null) {
          inNode.getOutput().disconnectFrom(inNode)
        }
        updateConnectors()
      }

      var updateConnectors = function () {
        $connectorPane.children().remove()
        $devicePane.children('.simcir-device').each(function () {
          const device = controller($(this))
          $.each(device.getInputs(), (i, inNode) => {
            if (inNode.getOutput() != null) {
              const p1 = offset(inNode.$ui)
              const p2 = offset(inNode.getOutput().$ui)
              const $conn = createConnector(p1.x, p1.y, p2.x, p2.y)
              if (inNode.getOutput().getValue() != null) {
                $conn.addClass('simcir-connector-hot')
              }
              $connectorPane.append($conn)
            }
          })
        })
      }

      const loadToolbox = function (data) {
        const vgap = 8
        let y = vgap
        $.each(data.toolbox, (i, deviceDef) => {
          // console.log(deviceDef)
          const $dev = createDevice(deviceDef)
          $toolboxDevicePane.append($dev)
          const size = controller($dev).getSize()
          transform($dev, (toolboxWidth - barWidth - size.width) / 2, y)
          y += (size.height + fontSize + vgap)
        })
        controller($scrollbar).setValues(0, 0, y, workspaceHeight)
      }

      const getData = function () {
        // renumber all id
        // setIdDevice()

        const toolbox = []
        const devices = []
        const connectors = []
        const clone = function (obj) {
          return JSON.parse(JSON.stringify(obj))
        }

        $toolboxDevicePane.children('.simcir-device').each(function () {
          const $dev = $(this)
          const device = controller($dev)
          toolbox.push(device.deviceDef)
        })
        $devicePane.children('.simcir-device').each(function () {
          const $dev = $(this)
          const device = controller($dev)
          $.each(device.getInputs(), (i, inNode) => {
            if (inNode.getOutput() != null) {
              // console.log(inNode, inNode.getOutput());
              connectors.push({
                din: inNode.description,
                dout: inNode.getOutput().description,
                from: inNode.id,
                to: inNode.getOutput().id
              })
            }
          })
          const pos = transform($dev)
          const deviceDef = clone(device.deviceDef)
          deviceDef.id = device.id
          deviceDef.x = pos.x
          deviceDef.y = pos.y
          deviceDef.label = device.getLabel()
          const state = device.getState()
          if (state != null) {
            deviceDef.state = state
          }
          devices.push(deviceDef)
        })
        return {
          width: data.width,
          height: data.height,
          showToolbox: data.showToolbox,
          editable: data.editable,
          toolbox,
          devices,
          connectors
        }
      }
      const getText = function () {
        const data = getData()

        let buf = ''
        const print = function (s) {
          buf += s
        }
        const println = function (s) {
          print(s)
          buf += '\r\n'
        }
        const printArray = function (array) {
          $.each(array, (i, item) => {
            println(`    ${JSON.stringify(item)
              .replace(/</g, '\\u003c').replace(/>/g, '\\u003e')
            }${i + 1 < array.length ? ',' : ''}`)
          })
        }
        println('{')
        println(`  "width":${data.width},`)
        println(`  "height":${data.height},`)
        println(`  "showToolbox":${data.showToolbox},`)
        println('  "toolbox":[')
        printArray(data.toolbox)
        println('  ],')
        println('  "devices":[')
        printArray(data.devices)
        println('  ],')
        println('  "connectors":[')
        printArray(data.connectors)
        println('  ]')
        print('}')
        return buf
      }

      //-------------------------------------------
      // mouse operations

      let dragMoveHandler = null
      let dragCompleteHandler = null

      const adjustDevice = function ($dev) {
        const pitch = unit / 2
        const adjust = function (v) { return Math.round(v / pitch) * pitch }
        const pos = transform($dev)
        const size = controller($dev).getSize()
        const x = Math.max(0, Math.min(pos.x,
          workspaceWidth - toolboxWidth - size.width))
        const y = Math.max(0, Math.min(pos.y,
          workspaceHeight - size.height))
        transform($dev, adjust(x), adjust(y))
      }

      const beginConnect = function (event, $target) {
        const $devFrom = $target.closest('.simcir-device')

        // console.log(controller($devFrom))
        const $srcNode = $target.closest('.simcir-node')
        const off = $workspace.offset()
        const pos = offset($srcNode)
        if ($srcNode.attr('simcir-node-type') == 'in') {
          disconnect($srcNode)
        }
        dragMoveHandler = function (event) {
          const x = event.pageX - off.left
          const y = event.pageY - off.top
          $temporaryPane.children().remove()
          $temporaryPane.append(createConnector(pos.x, pos.y, x, y))
        }
        dragCompleteHandler = function (event) {
          $temporaryPane.children().remove()
          const $dst = $(event.target)
          if (isActiveNode($dst)) {
            // console.log(event.target)
            const $dstNode = $dst.closest('.simcir-node')
            // console.log(controller($srcNode), controller($dstNode));
            connect($srcNode, $dstNode)
            updateConnectors()
          }
        }
      }

      const beginNewDevice = function (event, $target) {
        let $dev = $target.closest('.simcir-device')
        const pos = offset($dev)
        // console.log(controller($dev).deviceDef)
        $dev = createDevice(controller($dev).deviceDef, false, scope)
        transform($dev, pos.x, pos.y)
        $temporaryPane.append($dev)
        const dragPoint = {
          x: event.pageX - pos.x,
          y: event.pageY - pos.y
        }
        dragMoveHandler = function (event) {
          transform($dev,
            event.pageX - dragPoint.x,
            event.pageY - dragPoint.y)
        }
        dragCompleteHandler = function (event) {
          const $target = $(event.target)
          if ($target.closest('.simcir-toolbox').length == 0) {
            $dev.detach()
            const pos = transform($dev)
            transform($dev, pos.x - toolboxWidth, pos.y)
            adjustDevice($dev)
            addDevice($dev, true)
          } else {
            $dev.trigger('dispose')
          }
        }
      }

      let $selectedDevices = []
      const addSelected = function ($dev) {
        controller($dev).setSelected(true)
        $selectedDevices.push($dev)
      }
      const deselectAll = function () {
        $devicePane.children('.simcir-device').each(function () {
          controller($(this)).setSelected(false)
        })
        $selectedDevices = []
      }

      const beginMoveDevice = function (event, $target) {
        const $dev = $target.closest('.simcir-device')
        const pos = transform($dev)
        if (!controller($dev).isSelected()) {
          deselectAll()
          addSelected($dev)
          // to front.
          $dev.parent().append($dev.detach())
        }

        const dragPoint = {
          x: event.pageX - pos.x,
          y: event.pageY - pos.y
        }
        dragMoveHandler = function (event) {
          // disable events while dragging.
          enableEvents($dev, false)
          const curPos = transform($dev)
          const deltaPos = {
            x: event.pageX - dragPoint.x - curPos.x,
            y: event.pageY - dragPoint.y - curPos.y
          }
          $.each($selectedDevices, (i, $dev) => {
            const curPos = transform($dev)
            transform($dev,
              curPos.x + deltaPos.x,
              curPos.y + deltaPos.y)
          })
          updateConnectors()
        }
        dragCompleteHandler = function (event) {
          const $target = $(event.target)
          enableEvents($dev, true)
          $.each($selectedDevices, (i, $dev) => {
            if ($target.closest('.simcir-toolbox').length == 0) {
              adjustDevice($dev)
              updateConnectors()
            } else {
              removeDevice($dev)
            }
          })
        }
      }

      const beginSelectDevice = function (event, $target) {
        const intersect = function (rect1, rect2) {
          return !(
            rect1.x > rect2.x + rect2.width
              || rect1.y > rect2.y + rect2.height
              || rect1.x + rect1.width < rect2.x
              || rect1.y + rect1.height < rect2.y)
        }
        const pointToRect = function (p1, p2) {
          return {
            x: Math.min(p1.x, p2.x),
            y: Math.min(p1.y, p2.y),
            width: Math.abs(p1.x - p2.x),
            height: Math.abs(p1.y - p2.y)
          }
        }
        deselectAll()
        const off = $workspace.offset()
        const pos = offset($devicePane)
        const p1 = { x: event.pageX - off.left, y: event.pageY - off.top }
        dragMoveHandler = function (event) {
          deselectAll()
          const p2 = { x: event.pageX - off.left, y: event.pageY - off.top }
          const selRect = pointToRect(p1, p2)
          $devicePane.children('.simcir-device').each(function () {
            const $dev = $(this)
            const devPos = transform($dev)
            const devSize = controller($dev).getSize()
            const devRect = {
              x: devPos.x + pos.x,
              y: devPos.y + pos.y,
              width: devSize.width,
              height: devSize.height
            }
            if (intersect(selRect, devRect)) {
              addSelected($dev)
            }
          })
          $temporaryPane.children().remove()
          $temporaryPane.append(createSVGElement('rect')
            .attr(selRect)
            .attr('class', 'simcir-selection-rect'))
        }
      }

      const mouseDownHandler = function (event) {
        event.preventDefault()
        event.stopPropagation()
        const $target = $(event.target)
        if (!data.editable) {
          return
        }
        if (isActiveNode($target)) {
          beginConnect(event, $target)
        } else if ($target.closest('.simcir-device').length == 1) {
          if ($target.closest('.simcir-toolbox').length == 1) {
            beginNewDevice(event, $target)
          } else {
            beginMoveDevice(event, $target)
          }
        } else {
          beginSelectDevice(event, $target)
        }
        $(document).on('mousemove', mouseMoveHandler)
        $(document).on('mouseup', mouseUpHandler)
      }
      var mouseMoveHandler = function (event) {
        if (dragMoveHandler != null) {
          dragMoveHandler(event)
        }
      }
      var mouseUpHandler = function (event) {
        if (dragCompleteHandler != null) {
          dragCompleteHandler(event)
        }
        dragMoveHandler = null
        dragCompleteHandler = null
        $devicePane.children('.simcir-device').each(function () {
          enableEvents($(this), true)
        })
        $temporaryPane.children().remove()
        $(document).off('mousemove', mouseMoveHandler)
        $(document).off('mouseup', mouseUpHandler)
      }
      $workspace.on('mousedown', mouseDownHandler)

      //-------------------------------------------
      //

      loadToolbox(data)
      $.each(buildCircuit(data, false, scope), (i, $dev) => {
        addDevice($dev)
      })
      updateConnectors()

      controller($workspace, {
        data: getData,
        text: getText
      })

      return $workspace
    }

    const clearSimcir = function ($placeHolder) {
      $placeHolder = $($placeHolder[0])
      $placeHolder.find('.simcir-workspace').trigger('dispose')
      $placeHolder.children().remove()
      return $placeHolder
    }

    let $workspace
    var setupSimcir = function ($placeHolder, data) {
      $placeHolder = clearSimcir($placeHolder)

      $workspace = simcir.createWorkspace(data)
      const $dataArea = $('<textarea></textarea>')
        .addClass('simcir-json-data-area')
        .attr('readonly', 'readonly')
        .css('width', `${$workspace.attr('width')}px`)
        .css('height', `${$workspace.attr('height')}px`)
      let showData = false
      // console.log(JSON.parse(controller($workspace).text()));
      const toggle = function () {
        $workspace.css('display', !showData ? 'inline' : 'none')
        $dataArea.css('display', showData ? 'inline' : 'none')
        if (showData) {
          // console.log($workspace)
          $dataArea.val(controller($workspace).text()).focus()
        }
        showData = !showData
      }
      $placeHolder.text('')
      $placeHolder.append($('<div></div>')
        .addClass('simcir-body')
        .append($workspace)
        .append($dataArea)
        .on('click', (event) => {
          if (event.ctrlKey || event.metaKey) {
            toggle()
          }
        }))
      toggle()
      return $placeHolder
    }

    document.querySelector('.btn__simcir--save').onclick = function () {
      $('.simcir-help').each(async () => {
        const json = JSON.parse(controller($workspace).text())
        delete json.height
        delete json.width

        const opts = {
          id: findElem.id,
          jdata: {
            ...findElem.jdata,
            ...json,
            toolbox: custom_devices.devices.map(device => ({
              type: device.dname,
              jdata: device.jdata
            })),
            component
          }
        }

        const { data: updatedTerminal } = await HTTP.put(component, opts)
        if (updatedTerminal.id) {
          $store.commit('PUT_ITEM', opts)
        }
      })
    }

    $.extend($s, {
      registerDevice,
      clearSimcir,
      setupSimcir,
      createWorkspace,
      createSVGElement,
      offset,
      transform,
      enableEvents,
      graphics,
      controller,
      unit
    })
  }(simcir))

  //
  // built-in devices
  //

  !(function ($s) {
    // console.log('devices')
    const { $ } = $s

    // unit size
    const { unit } = $s

    const connectNode = function (in1, out1) {
      // set input value to output without inputValueChange event.
      const in1_super_setValue = in1.setValue
      in1.setValue = function (value, force) {
        const changed = in1.getValue() !== value
        in1_super_setValue(value, force)
        if (changed || force) {
          out1.setValue(in1.getValue())
        }
      }
    }

    const createPortFactory = function (type) {
      return function (device) {
        const in1 = device.addInput()
        const out1 = device.addOutput()
        connectNode(in1, out1)
        const super_createUI = device.createUI
        device.createUI = function () {
          super_createUI()
          const size = device.getSize()
          const cx = size.width / 2
          const cy = size.height / 2
          device.$ui.append($s.createSVGElement('circle')
            .attr({ cx, cy, r: unit / 2 })
            .attr('class', `simcir-port simcir-node-type-${type}`))
          device.$ui.append($s.createSVGElement('circle')
            .attr({ cx, cy, r: unit / 4 })
            .attr('class', 'simcir-port-hole'))
        }
      }
    }

    const createJointFactory = function () {
      const maxFadeCount = 16
      const fadeTimeout = 100

      const Direction = {
        WE: 0, NS: 1, EW: 2, SN: 3
      }

      return function (device) {
        const in1 = device.addInput()
        const out1 = device.addOutput()
        connectNode(in1, out1)

        const state = device.deviceDef.state || { direction: Direction.WE }
        device.getState = function () {
          return state
        }

        device.getSize = function () {
          return { width: unit, height: unit }
        }

        const super_createUI = device.createUI
        device.createUI = function () {
          super_createUI()

          const $label = device.$ui.children('.simcir-device-label')
          $label.attr('y', $label.attr('y') - unit / 4)

          const $point = $s.createSVGElement('circle')
            .css('pointer-events', 'none').css('opacity', 0).attr('r', 2)
            .addClass('simcir-connector')
            .addClass('simcir-joint-point')
          device.$ui.append($point)

          const $path = $s.createSVGElement('path')
            .css('pointer-events', 'none').css('opacity', 0)
            .addClass('simcir-connector')
          device.$ui.append($path)

          const $title = $s.createSVGElement('title')
            .text('Double-Click to change a direction.')

          const updatePoint = function () {
            $point.css('display', out1.getInputs().length > 1 ? '' : 'none')
          }

          updatePoint()

          const super_connectTo = out1.connectTo
          out1.connectTo = function (inNode) {
            super_connectTo(inNode)
            updatePoint()
          }
          const super_disconnectFrom = out1.disconnectFrom
          out1.disconnectFrom = function (inNode) {
            super_disconnectFrom(inNode)
            updatePoint()
          }

          const updateUI = function () {
            let x0; let y0; let x1; let
              y1
            x0 = y0 = x1 = y1 = unit / 2
            const d = unit / 2
            const { direction } = state
            if (direction == Direction.WE) {
              x0 -= d
              x1 += d
            } else if (direction == Direction.NS) {
              y0 -= d
              y1 += d
            } else if (direction == Direction.EW) {
              x0 += d
              x1 -= d
            } else if (direction == Direction.SN) {
              y0 += d
              y1 -= d
            }
            $path.attr('d', `M${x0} ${y0}L${x1} ${y1}`)
            $s.transform(in1.$ui, x0, y0)
            $s.transform(out1.$ui, x1, y1)
            $point.attr({ cx: x1, cy: y1 })
            if (direction == Direction.EW || direction == Direction.WE) {
              device.$ui.children('.simcir-device-body')
                .attr({
                  x: 0, y: unit / 4, width: unit, height: unit / 2
                })
            } else {
              device.$ui.children('.simcir-device-body')
                .attr({
                  x: unit / 4, y: 0, width: unit / 2, height: unit
                })
            }
          }

          updateUI()

          // fadeout a body.
          let fadeCount = 0
          const setOpacity = function (opacity) {
            device.$ui.children('.simcir-device-body,.simcir-node')
              .css('opacity', opacity)
            $path.css('opacity', 1 - opacity)
            $point.css('opacity', 1 - opacity)
          }
          var fadeout = function () {
            window.setTimeout(() => {
              if (fadeCount > 0) {
                fadeCount -= 1
                setOpacity(fadeCount / maxFadeCount)
                fadeout()
              }
            }, fadeTimeout)
          }

          const isEditable = function ($dev) {
            const $workspace = $dev.closest('.simcir-workspace')
            return !!$s.controller($workspace).data().editable
          }
          const device_mouseoutHandler = function (event) {
            if (!isEditable($(event.target))) {
              return
            }
            if (!device.isSelected()) {
              fadeCount = maxFadeCount
              fadeout()
            }
          }
          const device_dblclickHandler = function (event) {
            if (!isEditable($(event.target))) {
              return
            }
            state.direction = (state.direction + 1) % 4
            updateUI()
            // update connectors.
            $(this).trigger('mousedown').trigger('mouseup')
          }

          device.$ui.on('mouseover', (event) => {
            if (!isEditable($(event.target))) {
              $title.text('')
              return
            }
            setOpacity(1)
            fadeCount = 0
          }).on('deviceAdd', function () {
            if ($(this).closest('BODY').length == 0) {
              setOpacity(0)
            }
            $(this).append($title).on('mouseout', device_mouseoutHandler)
              .on('dblclick', device_dblclickHandler)
            // hide a label
            $label.css('display', 'none')
          }).on('deviceRemove', function () {
            $(this).off('mouseout', device_mouseoutHandler)
              .off('dblclick', device_dblclickHandler)
            $title.remove()
            // show a label
            $label.css('display', '')
          }).on('deviceSelect', () => {
            if (device.isSelected()) {
              setOpacity(1)
              fadeCount = 0
            } else if (fadeCount == 0) {
              setOpacity(0)
            }
          })
        }
      }
    }

    // // register built-in devices
    // $s.registerDevice('In', createPortFactory('in'))
    // $s.registerDevice('Out', createPortFactory('out'))
    // $s.registerDevice('Joint', createJointFactory())
  }(simcir))

  //
  // SimcirJS - basicset
  //
  // Copyright (c) 2014 Kazuhiko Arase
  //
  // URL: http://www.d-project.com/
  //
  // Licensed under the MIT license:
  //  http://www.opensource.org/licenses/mit-license.php
  //

  // includes following device types:
  //  DC
  //  LED
  //  PushOff
  //  PushOn
  //  Toggle
  //  BUF
  //  NOT
  //  AND
  //  NAND
  //  OR
  //  NOR
  //  EOR
  //  ENOR
  //  OSC
  //  7seg
  //  16seg
  //  4bit7seg
  //  RotaryEncoder
  //  BusIn
  //  BusOut

  !(function ($s) {
    const { $ } = $s

    // unit size
    const { unit } = $s

    // red/black
    const defaultLEDColor = '#ff0000'
    const defaultLEDBgColor = '#000000'

    const multiplyColor = (function () {
      const HEX = '0123456789abcdef'
      const toIColor = function (sColor) {
        if (!sColor) {
          return 0
        }
        sColor = sColor.toLowerCase()
        if (sColor.match(/^#[0-9a-f]{3}$/i)) {
          var iColor = 0
          for (var i = 0; i < 6; i += 1) {
            iColor = (iColor << 4) | HEX.indexOf(sColor.charAt((i >> 1) + 1))
          }
          return iColor
        } if (sColor.match(/^#[0-9a-f]{6}$/i)) {
          var iColor = 0
          for (var i = 0; i < 6; i += 1) {
            iColor = (iColor << 4) | HEX.indexOf(sColor.charAt(i + 1))
          }
          return iColor
        }
        return 0
      }
      const toSColor = function (iColor) {
        let sColor = '#'
        for (let i = 0; i < 6; i += 1) {
          sColor += HEX.charAt((iColor >>> (5 - i) * 4) & 0x0f)
        }
        return sColor
      }
      const toRGB = function (iColor) {
        return {
          r: (iColor >>> 16) & 0xff,
          g: (iColor >>> 8) & 0xff,
          b: iColor & 0xff
        }
      }
      const multiplyColor = function (iColor1, iColor2, ratio) {
        const c1 = toRGB(iColor1)
        const c2 = toRGB(iColor2)
        const mc = function (v1, v2, ratio) {
          return ~~Math.max(0, Math.min((v1 - v2) * ratio + v2, 255))
        }
        return (mc(c1.r, c2.r, ratio) << 16)
          | (mc(c1.g, c2.g, ratio) << 8) | mc(c1.b, c2.b, ratio)
      }
      return function (color1, color2, ratio) {
        return toSColor(multiplyColor(
          toIColor(color1), toIColor(color2), ratio,
        ))
      }
    }())

    // symbol draw functions
    const drawBUF = function (g, x, y, width, height) {
      g.moveTo(x, y)
      g.lineTo(x + width, y + height / 2)
      g.lineTo(x, y + height)
      g.lineTo(x, y)
      g.closePath(true)
    }
    const drawAND = function (g, x, y, width, height) {
      g.moveTo(x, y)
      g.curveTo(x + width, y, x + width, y + height / 2)
      g.curveTo(x + width, y + height, x, y + height)
      g.lineTo(x, y)
      g.closePath(true)
    }
    const drawOR = function (g, x, y, width, height) {
      const depth = width * 0.2
      g.moveTo(x, y)
      g.curveTo(x + width - depth, y, x + width, y + height / 2)
      g.curveTo(x + width - depth, y + height, x, y + height)
      g.curveTo(x + depth, y + height, x + depth, y + height / 2)
      g.curveTo(x + depth, y, x, y)
      g.closePath(true)
    }
    const drawEOR = function (g, x, y, width, height) {
      drawOR(g, x + 3, y, width - 3, height)
      const depth = (width - 3) * 0.2
      g.moveTo(x, y + height)
      g.curveTo(x + depth, y + height, x + depth, y + height / 2)
      g.curveTo(x + depth, y, x, y)
      g.closePath()
    }
    const drawNOT = function (g, x, y, width, height) {
      drawBUF(g, x - 1, y, width - 2, height)
      g.drawCircle(x + width - 1, y + height / 2, 2)
    }
    const drawNAND = function (g, x, y, width, height) {
      drawAND(g, x - 1, y, width - 2, height)
      g.drawCircle(x + width - 1, y + height / 2, 2)
    }
    const drawNOR = function (g, x, y, width, height) {
      drawOR(g, x - 1, y, width - 2, height)
      g.drawCircle(x + width - 1, y + height / 2, 2)
    }
    const drawENOR = function (g, x, y, width, height) {
      drawEOR(g, x - 1, y, width - 2, height)
      g.drawCircle(x + width - 1, y + height / 2, 2)
    }
    // logical functions
    const AND = function (a, b) { return a & b }
    const OR = function (a, b) { return a | b }
    const EOR = function (a, b) { return a ^ b }
    const BUF = function (a) { return (a == 1) ? 1 : 0 }
    const NOT = function (a) { return (a == 1) ? 0 : 1 }

    const onValue = 1
    const offValue = null
    const isHot = function (v) { return v != null }
    const intValue = function (v) { return isHot(v) ? 1 : 0 }

    const createSwitchFactory = function (type) {
      return function (device) {
        const in1 = device.addInput()
        const out1 = device.addOutput()
        let on = (type == 'PushOff')

        if (type == 'Toggle' && device.deviceDef.state) {
          on = device.deviceDef.state.on
        }
        device.getState = function () {
          return type == 'Toggle' ? { on } : null
        }

        device.$ui.on('inputValueChange', () => {
          if (on) {
            out1.setValue(in1.getValue())
          }
        })
        const updateOutput = function () {
          out1.setValue(on ? in1.getValue() : null)
        }
        updateOutput()

        const super_createUI = device.createUI
        device.createUI = function () {
          super_createUI()
          const size = device.getSize()
          const $button = $s.createSVGElement('rect')
            .attr({
              x: size.width / 4,
              y: size.height / 4,
              width: size.width / 2,
              height: size.height / 2,
              rx: 2,
              ry: 2
            })
          $button.addClass('simcir-basicset-switch-button')
          if (type == 'Toggle' && on) {
            $button.addClass('simcir-basicset-switch-button-pressed')
          }
          device.$ui.append($button)
          const button_mouseDownHandler = function (event) {
            event.preventDefault()
            event.stopPropagation()
            if (type == 'PushOn') {
              on = true
              $button.addClass('simcir-basicset-switch-button-pressed')
            } else if (type == 'PushOff') {
              on = false
              $button.addClass('simcir-basicset-switch-button-pressed')
            } else if (type == 'Toggle') {
              on = !on
              $button.addClass('simcir-basicset-switch-button-pressed')
            }
            updateOutput()
            $(document).on('mouseup', button_mouseUpHandler)
            $(document).on('touchend', button_mouseUpHandler)
          }
          var button_mouseUpHandler = function (event) {
            if (type == 'PushOn') {
              on = false
              $button.removeClass('simcir-basicset-switch-button-pressed')
            } else if (type == 'PushOff') {
              on = true
              $button.removeClass('simcir-basicset-switch-button-pressed')
            } else if (type == 'Toggle') {
              // keep state
              if (!on) {
                $button.removeClass('simcir-basicset-switch-button-pressed')
              }
            }
            updateOutput()
            $(document).off('mouseup', button_mouseUpHandler)
            $(document).off('touchend', button_mouseUpHandler)
          }
          device.$ui.on('deviceAdd', () => {
            $s.enableEvents($button, true)
            $button.on('mousedown', button_mouseDownHandler)
            $button.on('touchstart', button_mouseDownHandler)
          })
          device.$ui.on('deviceRemove', () => {
            $s.enableEvents($button, false)
            $button.off('mousedown', button_mouseDownHandler)
            $button.off('touchstart', button_mouseDownHandler)
          })
          device.$ui.addClass('simcir-basicset-switch')
        }
      }
    }

    const createLogicGateFactory = function (op, out, draw) {
      return function (device) {
        const numInputs = (op == null) ? 1
          : Math.max(2, device.deviceDef.numInputs || 2)
        device.halfPitch = numInputs > 2
        for (let i = 0; i < numInputs; i += 1) {
          device.addInput()
        }
        device.addOutput()
        const inputs = device.getInputs()
        const outputs = device.getOutputs()
        device.$ui.on('inputValueChange', () => {
          let b = intValue(inputs[0].getValue())
          if (op != null) {
            for (let i = 1; i < inputs.length; i += 1) {
              b = op(b, intValue(inputs[i].getValue()))
            }
          }
          b = out(b)
          outputs[0].setValue((b == 1) ? 1 : null)
        })
        const super_createUI = device.createUI
        device.createUI = function () {
          super_createUI()
          const size = device.getSize()
          const g = $s.graphics(device.$ui)
          g.attr.class = 'simcir-basicset-symbol'
          draw(g,
            (size.width - unit) / 2,
            (size.height - unit) / 2,
            unit, unit)
          if (op != null) {
            device.doc = {
              params: [
                {
                  name: 'numInputs',
                  type: 'number',
                  defaultValue: 2,
                  description: 'number of inputs.'
                }
              ],
              code: `{"type":"${device.deviceDef.type}","numInputs":2}`
            }
          }
        }
      }
    }

    /*
    var segBase = function() {
      return {
        width: 0,
        height: 0,
        allSegments: '',
        drawSegment: function(g, segment, color) {},
        drawPoint: function(g, color) {}
      };
    };
    */

    const _7Seg = (function () {
      const _SEGMENT_DATA = {
        a: [575, 138, 494, 211, 249, 211, 194, 137, 213, 120, 559, 120],
        b: [595, 160, 544, 452, 493, 500, 459, 456, 500, 220, 582, 146],
        c: [525, 560, 476, 842, 465, 852, 401, 792, 441, 562, 491, 516],
        d: [457, 860, 421, 892, 94, 892, 69, 864, 144, 801, 394, 801],
        e: [181, 560, 141, 789, 61, 856, 48, 841, 96, 566, 148, 516],
        f: [241, 218, 200, 453, 150, 500, 115, 454, 166, 162, 185, 145],
        g: [485, 507, 433, 555, 190, 555, 156, 509, 204, 464, 451, 464]
      }
      return {
        width: 636,
        height: 1000,
        allSegments: 'abcdefg',
        drawSegment(g, segment, color) {
          if (!color) {
            return
          }
          const data = _SEGMENT_DATA[segment]
          const numPoints = data.length / 2
          g.attr.fill = color
          for (let i = 0; i < numPoints; i += 1) {
            const x = data[i * 2]
            const y = data[i * 2 + 1]
            if (i == 0) {
              g.moveTo(x, y)
            } else {
              g.lineTo(x, y)
            }
          }
          g.closePath(true)
        },
        drawPoint(g, color) {
          if (!color) {
            return
          }
          g.attr.fill = color
          g.drawCircle(542, 840, 46)
        }
      }
    }())

    const _16Seg = (function () {
      const _SEGMENT_DATA = {
        a: [255, 184, 356, 184, 407, 142, 373, 102, 187, 102],
        b: [418, 144, 451, 184, 552, 184, 651, 102, 468, 102],
        c: [557, 190, 507, 455, 540, 495, 590, 454, 656, 108],
        d: [487, 550, 438, 816, 506, 898, 573, 547, 539, 507],
        e: [281, 863, 315, 903, 500, 903, 432, 821, 331, 821],
        f: [35, 903, 220, 903, 270, 861, 236, 821, 135, 821],
        g: [97, 548, 30, 897, 129, 815, 180, 547, 147, 507],
        h: [114, 455, 148, 495, 198, 454, 248, 189, 181, 107],
        i: [233, 315, 280, 452, 341, 493, 326, 331, 255, 200],
        j: [361, 190, 334, 331, 349, 485, 422, 312, 445, 189, 412, 149],
        k: [430, 316, 354, 492, 432, 452, 522, 334, 547, 200],
        l: [354, 502, 408, 542, 484, 542, 534, 500, 501, 460, 434, 460],
        m: [361, 674, 432, 805, 454, 691, 405, 550, 351, 509],
        n: [265, 693, 242, 816, 276, 856, 326, 815, 353, 676, 343, 518],
        o: [255, 546, 165, 671, 139, 805, 258, 689, 338, 510],
        p: [153, 502, 187, 542, 254, 542, 338, 500, 278, 460, 203, 460]
      }
      return {
        width: 690,
        height: 1000,
        allSegments: 'abcdefghijklmnop',
        drawSegment(g, segment, color) {
          if (!color) {
            return
          }
          const data = _SEGMENT_DATA[segment]
          const numPoints = data.length / 2
          g.attr.fill = color
          for (let i = 0; i < numPoints; i += 1) {
            const x = data[i * 2]
            const y = data[i * 2 + 1]
            if (i == 0) {
              g.moveTo(x, y)
            } else {
              g.lineTo(x, y)
            }
          }
          g.closePath(true)
        },
        drawPoint(g, color) {
          if (!color) {
            return
          }
          g.attr.fill = color
          g.drawCircle(610, 900, 30)
        }
      }
    }())

    const drawSeg = function (seg, g, pattern, hiColor, loColor, bgColor) {
      g.attr.stroke = 'none'
      if (bgColor) {
        g.attr.fill = bgColor
        g.drawRect(0, 0, seg.width, seg.height)
      }
      let on
      for (let i = 0; i < seg.allSegments.length; i += 1) {
        const c = seg.allSegments.charAt(i)
        on = (pattern != null && pattern.indexOf(c) != -1)
        seg.drawSegment(g, c, on ? hiColor : loColor)
      }
      on = (pattern != null && pattern.indexOf('.') != -1)
      seg.drawPoint(g, on ? hiColor : loColor)
    }

    const createSegUI = function (device, seg) {
      const size = device.getSize()
      const sw = seg.width
      const sh = seg.height
      const dw = size.width - unit
      const dh = size.height - unit
      const scale = (sw / sh > dw / dh) ? dw / sw : dh / sh
      const tx = (size.width - seg.width * scale) / 2
      const ty = (size.height - seg.height * scale) / 2
      return $s.createSVGElement('g')
        .attr('transform', `translate(${tx} ${ty})`
            + ` scale(${scale}) `)
    }

    const createLEDSegFactory = function (seg) {
      return function (device) {
        const hiColor = device.deviceDef.color || defaultLEDColor
        const bgColor = device.deviceDef.bgColor || defaultLEDBgColor
        const loColor = multiplyColor(hiColor, bgColor, 0.25)
        const allSegs = `${seg.allSegments}.`
        device.halfPitch = true
        for (let i = 0; i < allSegs.length; i += 1) {
          device.addInput()
        }

        const super_getSize = device.getSize
        device.getSize = function () {
          const size = super_getSize()
          return { width: unit * 4, height: size.height }
        }

        const super_createUI = device.createUI
        device.createUI = function () {
          super_createUI()

          const $seg = createSegUI(device, seg)
          device.$ui.append($seg)

          const update = function () {
            let segs = ''
            for (let i = 0; i < allSegs.length; i += 1) {
              if (isHot(device.getInputs()[i].getValue())) {
                segs += allSegs.charAt(i)
              }
            }
            $seg.children().remove()
            drawSeg(seg, $s.graphics($seg), segs,
              hiColor, loColor, bgColor)
          }
          device.$ui.on('inputValueChange', update)
          update()
          device.doc = {
            params: [
              {
                name: 'color',
                type: 'string',
                defaultValue: defaultLEDColor,
                description: 'color in hexadecimal.'
              },
              {
                name: 'bgColor',
                type: 'string',
                defaultValue: defaultLEDBgColor,
                description: 'background color in hexadecimal.'
              }
            ],
            code: `{"type":"${device.deviceDef.type
            }","color":"${defaultLEDColor}"}`
          }
        }
      }
    }

    const createLED4bitFactory = function () {
      const _PATTERNS = {
        0: 'abcdef',
        1: 'bc',
        2: 'abdeg',
        3: 'abcdg',
        4: 'bcfg',
        5: 'acdfg',
        6: 'acdefg',
        7: 'abc',
        8: 'abcdefg',
        9: 'abcdfg',
        a: 'abcefg',
        b: 'cdefg',
        c: 'adef',
        d: 'bcdeg',
        e: 'adefg',
        f: 'aefg'
      }

      const getPattern = function (value) {
        return _PATTERNS['0123456789abcdef'.charAt(value)]
      }

      const seg = _7Seg

      return function (device) {
        const hiColor = device.deviceDef.color || defaultLEDColor
        const bgColor = device.deviceDef.bgColor || defaultLEDBgColor
        const loColor = multiplyColor(hiColor, bgColor, 0.25)
        for (let i = 0; i < 4; i += 1) {
          device.addInput()
        }

        const super_getSize = device.getSize
        device.getSize = function () {
          const size = super_getSize()
          return { width: unit * 4, height: size.height }
        }

        const super_createUI = device.createUI
        device.createUI = function () {
          super_createUI()

          const $seg = createSegUI(device, seg)
          device.$ui.append($seg)

          const update = function () {
            let value = 0
            for (let i = 0; i < 4; i += 1) {
              if (isHot(device.getInputs()[i].getValue())) {
                value += (1 << i)
              }
            }
            $seg.children().remove()
            drawSeg(seg, $s.graphics($seg), getPattern(value),
              hiColor, loColor, bgColor)
          }
          device.$ui.on('inputValueChange', update)
          update()
          device.doc = {
            params: [
              {
                name: 'color',
                type: 'string',
                defaultValue: defaultLEDColor,
                description: 'color in hexadecimal.'
              },
              {
                name: 'bgColor',
                type: 'string',
                defaultValue: defaultLEDBgColor,
                description: 'background color in hexadecimal.'
              }
            ],
            code: `{"type":"${device.deviceDef.type
            }","color":"${defaultLEDColor}"}`
          }
        }
      }
    }

    const createRotaryEncoderFactory = function () {
      const _MIN_ANGLE = 45
      const _MAX_ANGLE = 315
      const thetaToAngle = function (theta) {
        let angle = (theta - Math.PI / 2) / Math.PI * 180
        while (angle < 0) {
          angle += 360
        }
        while (angle > 360) {
          angle -= 360
        }
        return angle
      }
      return function (device) {
        const numOutputs = Math.max(2, device.deviceDef.numOutputs || 4)
        device.halfPitch = numOutputs > 4
        device.addInput()
        for (let i = 0; i < numOutputs; i += 1) {
          device.addOutput()
        }

        const super_getSize = device.getSize
        device.getSize = function () {
          const size = super_getSize()
          return { width: unit * 4, height: size.height }
        }

        const super_createUI = device.createUI
        device.createUI = function () {
          super_createUI()
          const size = device.getSize()

          const $knob = $s.createSVGElement('g')
            .attr('class', 'simcir-basicset-knob')
            .append($s.createSVGElement('rect')
              .attr({
                x: -10, y: -10, width: 20, height: 20
              }))
          const r = Math.min(size.width, size.height) / 4 * 1.5
          const g = $s.graphics($knob)
          g.drawCircle(0, 0, r)
          g.attr.class = 'simcir-basicset-knob-mark'
          g.moveTo(0, 0)
          g.lineTo(r, 0)
          g.closePath()
          device.$ui.append($knob)

          let _angle = _MIN_ANGLE
          const setAngle = function (angle) {
            _angle = Math.max(_MIN_ANGLE, Math.min(angle, _MAX_ANGLE))
            update()
          }

          let dragPoint = null
          const knob_mouseDownHandler = function (event) {
            event.preventDefault()
            event.stopPropagation()
            dragPoint = { x: event.pageX, y: event.pageY }
            $(document).on('mousemove', knob_mouseMoveHandler)
            $(document).on('mouseup', knob_mouseUpHandler)
          }
          var knob_mouseMoveHandler = function (event) {
            const off = $knob.parent('svg').offset()
            const pos = $s.offset($knob)
            const cx = off.left + pos.x
            const cy = off.top + pos.y
            const dx = event.pageX - cx
            const dy = event.pageY - cy
            if (dx == 0 && dy == 0) return
            setAngle(thetaToAngle(Math.atan2(dy, dx)))
          }
          var knob_mouseUpHandler = function (event) {
            $(document).off('mousemove', knob_mouseMoveHandler)
            $(document).off('mouseup', knob_mouseUpHandler)
          }
          device.$ui.on('deviceAdd', () => {
            $s.enableEvents($knob, true)
            $knob.on('mousedown', knob_mouseDownHandler)
          })
          device.$ui.on('deviceRemove', () => {
            $s.enableEvents($knob, false)
            $knob.off('mousedown', knob_mouseDownHandler)
          })

          var update = function () {
            $s.transform($knob, size.width / 2,
              size.height / 2, _angle + 90)
            const max = 1 << numOutputs
            const value = Math.min(((_angle - _MIN_ANGLE)
                / (_MAX_ANGLE - _MIN_ANGLE) * max), max - 1)
            for (let i = 0; i < numOutputs; i += 1) {
              device.getOutputs()[i].setValue((value & (1 << i))
                ? device.getInputs()[0].getValue() : null)
            }
          }
          device.$ui.on('inputValueChange', update)
          update()
          device.doc = {
            params: [
              {
                name: 'numOutputs',
                type: 'number',
                defaultValue: 4,
                description: 'number of outputs.'
              }
            ],
            code: `{"type":"${device.deviceDef.type}","numOutputs":4}`
          }
        }
      }
    }

    // // register direct current source
    // $s.registerDevice('DC', (device) => {
    //   device.addOutput()
    //   const super_createUI = device.createUI
    //   device.createUI = function () {
    //     super_createUI()
    //     device.$ui.addClass('simcir-basicset-dc')
    //   }
    //   device.$ui.on('deviceAdd', () => {
    //     device.getOutputs()[0].setValue(onValue)
    //   })
    //   device.$ui.on('deviceRemove', () => {
    //     device.getOutputs()[0].setValue(null)
    //   })
    // })

    // // register simple LED
    // $s.registerDevice('LED', (device) => {
    //   const in1 = device.addInput()
    //   const super_createUI = device.createUI
    //   device.createUI = function () {
    //     super_createUI()
    //     const hiColor = device.deviceDef.color || defaultLEDColor
    //     const bgColor = device.deviceDef.bgColor || defaultLEDBgColor
    //     const loColor = multiplyColor(hiColor, bgColor, 0.25)
    //     const bLoColor = multiplyColor(hiColor, bgColor, 0.2)
    //     const bHiColor = multiplyColor(hiColor, bgColor, 0.8)
    //     const size = device.getSize()
    //     const $ledbase = $s.createSVGElement('circle')
    //       .attr({ cx: size.width / 2, cy: size.height / 2, r: size.width / 4 })
    //       .attr('stroke', 'none')
    //       .attr('fill', bLoColor)
    //     device.$ui.append($ledbase)
    //     const $led = $s.createSVGElement('circle')
    //       .attr({ cx: size.width / 2, cy: size.height / 2, r: size.width / 4 * 0.8 })
    //       .attr('stroke', 'none')
    //       .attr('fill', loColor)
    //     device.$ui.append($led)
    //     device.$ui.on('inputValueChange', () => {
    //       $ledbase.attr('fill', isHot(in1.getValue()) ? bHiColor : bLoColor)
    //       $led.attr('fill', isHot(in1.getValue()) ? hiColor : loColor)
    //     })
    //     device.doc = {
    //       params: [
    //         {
    //           name: 'color',
    //           type: 'string',
    //           defaultValue: defaultLEDColor,
    //           description: 'color in hexadecimal.'
    //         },
    //         {
    //           name: 'bgColor',
    //           type: 'string',
    //           defaultValue: defaultLEDBgColor,
    //           description: 'background color in hexadecimal.'
    //         }
    //       ],
    //       code: `{"type":"${device.deviceDef.type
    //       }","color":"${defaultLEDColor}"}`
    //     }
    //   }
    // })

    // // register switches
    // $s.registerDevice('PushOff', createSwitchFactory('PushOff'))
    // $s.registerDevice('PushOn', createSwitchFactory('PushOn'))
    // $s.registerDevice('Toggle', createSwitchFactory('Toggle'))

    // // register logic gates
    // $s.registerDevice('BUF', createLogicGateFactory(null, BUF, drawBUF))
    // $s.registerDevice('NOT', createLogicGateFactory(null, NOT, drawNOT))
    // $s.registerDevice('AND', createLogicGateFactory(AND, BUF, drawAND))
    // $s.registerDevice('NAND', createLogicGateFactory(AND, NOT, drawNAND))
    // $s.registerDevice('OR', createLogicGateFactory(OR, BUF, drawOR))
    // $s.registerDevice('NOR', createLogicGateFactory(OR, NOT, drawNOR))
    // $s.registerDevice('XOR', createLogicGateFactory(EOR, BUF, drawEOR))
    // $s.registerDevice('XNOR', createLogicGateFactory(EOR, NOT, drawENOR))
    // // deprecated. not displayed in the default toolbox.
    // $s.registerDevice('EOR', createLogicGateFactory(EOR, BUF, drawEOR), true)
    // $s.registerDevice('ENOR', createLogicGateFactory(EOR, NOT, drawENOR), true)

    // // register Oscillator
    // $s.registerDevice('OSC', (device) => {
    //   const freq = device.deviceDef.freq || 10
    //   const delay = ~~(500 / freq)
    //   const out1 = device.addOutput()
    //   let timerId = null
    //   let on = false
    //   device.$ui.on('deviceAdd', () => {
    //     timerId = window.setInterval(() => {
    //       out1.setValue(on ? onValue : offValue)
    //       on = !on
    //     }, delay)
    //   })
    //   device.$ui.on('deviceRemove', () => {
    //     if (timerId != null) {
    //       window.clearInterval(timerId)
    //       timerId = null
    //     }
    //   })
    //   const super_createUI = device.createUI
    //   device.createUI = function () {
    //     super_createUI()
    //     device.$ui.addClass('simcir-basicset-osc')
    //     device.doc = {
    //       params: [
    //         {
    //           name: 'freq',
    //           type: 'number',
    //           defaultValue: '10',
    //           description: 'frequency of an oscillator.'
    //         }
    //       ],
    //       code: `{"type":"${device.deviceDef.type}","freq":10}`
    //     }
    //   }
    // })

    // // register LED seg
    // $s.registerDevice('7seg', createLEDSegFactory(_7Seg))
    // $s.registerDevice('16seg', createLEDSegFactory(_16Seg))
    // $s.registerDevice('4bit7seg', createLED4bitFactory())

    // // register Rotary Encoder
    // $s.registerDevice('RotaryEncoder', createRotaryEncoderFactory())

    // const createBusIn = () => (device) => {
    //   const numOutputs = Math.max(2, device.deviceDef.numOutputs || 8)
    //   device.halfPitch = true
    //   device.addInput('', `x${numOutputs}`)
    //   for (let i = 0; i < numOutputs; i += 1) {
    //     device.addOutput()
    //   }
    //   const extractValue = function (busValue, i) {
    //     return (busValue != null && typeof busValue === 'object'
    //           && typeof busValue[i] !== 'undefined') ? busValue[i] : null
    //   }
    //   device.$ui.on('inputValueChange', () => {
    //     const busValue = device.getInputs()[0].getValue()
    //     for (let i = 0; i < numOutputs; i += 1) {
    //       device.getOutputs()[i].setValue(extractValue(busValue, i))
    //     }
    //   })
    //   const super_createUI = device.createUI
    //   device.createUI = function () {
    //     super_createUI()
    //     device.doc = {
    //       params: [
    //         {
    //           name: 'numOutputs',
    //           type: 'number',
    //           defaultValue: 8,
    //           description: 'number of outputs.'
    //         }
    //       ],
    //       code: `{"type":"${device.deviceDef.type}","numOutputs":8}`
    //     }
    //   }
    // }

    // $s.registerDevice('BusIn', createBusIn())

    const createBusOut = (inputs = [], outputs = []) => (device) => {
      const numInputs = Math.max(inputs.length, device.deviceDef.numInputs || inputs.length)
      device.halfPitch = true
      inputs.forEach((input) => {
        device.addInput('', input)
      })
      outputs.forEach((output) => {
        device.addOutput('', output)
      })
      // device.addOutput('', `x${numInputs}`);
      device.$ui.on('inputValueChange', () => {
        const busValue = []
        let hotCount = 0
        for (let i = 0; i < numInputs; i += 1) {
          const value = device.getInputs()[i].getValue()
          if (isHot(value)) {
            hotCount += 1
          }
          busValue.push(value)
        }
        if (device.getOutputs().length) {
          device.getOutputs()[0].setValue(
            (hotCount > 0) ? busValue : null,
          )
        }
      })
      // const super_createUI = device.createUI;
      // device.createUI = function () {
      //   super_createUI();
      //   device.doc = {
      //     params: [
      //       {
      //         name: 'numInputs',
      //         type: 'number',
      //         defaultValue: 8,
      //         description: 'number of inputs.',
      //       },
      //     ],
      //     code: `{"type":"${device.deviceDef.type}","numInputs":8}`,
      //   };
      // };
    }

    // $s.registerDevice('BusOut', createBusOut())

    custom_devices.devices.forEach((device) => {
      $s.registerDevice(device, createBusOut(device.din, device.dout))
    })
  }(simcir))

  // let simcir_text

  const init = () => {
    const {$} = simcir
    $('.simcir-help').each(function() {
      const $placeHolder = $(this);
      const text = $placeHolder.text().replace(/^\s+|\s+$/g, '');
      // simcir_text = text
      simcir.setupSimcir($placeHolder, JSON.parse(text || '{}'));
    });
  }
  
  init()
  // export {init}


  //
  // SimcirJS - library
  //
  // Copyright (c) 2014 Kazuhiko Arase
  //
  // URL: http://www.d-project.com/
  //
  // Licensed under the MIT license:
  //  http://www.opensource.org/licenses/mit-license.php
  //

  // includes following device types:
  //  RS-FF
  //  JK-FF
  //  T-FF
  //  D-FF
  //  8bitCounter
  //  HalfAdder
  //  FullAdder
  //  4bitAdder
  //  2to4BinaryDecoder
  //  3to8BinaryDecoder
  //  4to16BinaryDecoder

  // simcir.registerDevice('RS-FF',
  //   {
  //     width: 320,
  //     height: 160,
  //     showToolbox: false,
  //     toolbox: [
  //     ],
  //     devices: [
  //       {
  //         type: 'NAND', id: 'dev0', x: 184, y: 32, label: 'NAND',
  //       },
  //       {
  //         type: 'NAND', id: 'dev1', x: 184, y: 80, label: 'NAND',
  //       },
  //       {
  //         type: 'In', id: 'dev2', x: 136, y: 24, label: '~S',
  //       },
  //       {
  //         type: 'In', id: 'dev3', x: 136, y: 88, label: '~R',
  //       },
  //       {
  //         type: 'Out', id: 'dev4', x: 232, y: 32, label: 'Q',
  //       },
  //       {
  //         type: 'Out', id: 'dev5', x: 232, y: 80, label: '~Q',
  //       },
  //       {
  //         type: 'PushOff', id: 'dev6', x: 88, y: 24, label: 'PushOff',
  //       },
  //       {
  //         type: 'PushOff', id: 'dev7', x: 88, y: 88, label: 'PushOff',
  //       },
  //       {
  //         type: 'DC', id: 'dev8', x: 40, y: 56, label: 'DC',
  //       },
  //     ],
  //     connectors: [
  //       { from: 'dev0.in0', to: 'dev2.out0' },
  //       { from: 'dev0.in1', to: 'dev1.out0' },
  //       { from: 'dev1.in0', to: 'dev0.out0' },
  //       { from: 'dev1.in1', to: 'dev3.out0' },
  //       { from: 'dev2.in0', to: 'dev6.out0' },
  //       { from: 'dev3.in0', to: 'dev7.out0' },
  //       { from: 'dev4.in0', to: 'dev0.out0' },
  //       { from: 'dev5.in0', to: 'dev1.out0' },
  //       { from: 'dev6.in0', to: 'dev8.out0' },
  //       { from: 'dev7.in0', to: 'dev8.out0' },
  //     ],
  //   });

  // simcir.registerDevice('JK-FF',
  //   {
  //     width: 480,
  //     height: 240,
  //     showToolbox: false,
  //     toolbox: [
  //     ],
  //     devices: [
  //       {
  //         type: 'RS-FF', id: 'dev0', x: 216, y: 112, label: 'RS-FF',
  //       },
  //       {
  //         type: 'RS-FF', id: 'dev1', x: 344, y: 112, label: 'RS-FF',
  //       },
  //       {
  //         type: 'NAND', numInputs: 3, id: 'dev2', x: 168, y: 80, label: 'NAND',
  //       },
  //       {
  //         type: 'NAND', numInputs: 3, id: 'dev3', x: 168, y: 144, label: 'NAND',
  //       },
  //       {
  //         type: 'NAND', id: 'dev4', x: 296, y: 80, label: 'NAND',
  //       },
  //       {
  //         type: 'NAND', id: 'dev5', x: 296, y: 144, label: 'NAND',
  //       },
  //       {
  //         type: 'NOT', id: 'dev6', x: 168, y: 24, label: 'NOT',
  //       },
  //       {
  //         type: 'In', id: 'dev7', x: 120, y: 64, label: 'J',
  //       },
  //       {
  //         type: 'In', id: 'dev8', x: 120, y: 112, label: 'CLK',
  //       },
  //       {
  //         type: 'In', id: 'dev9', x: 120, y: 160, label: 'K',
  //       },
  //       {
  //         type: 'Out', id: 'dev10', x: 424, y: 80, label: 'Q',
  //       },
  //       {
  //         type: 'Out', id: 'dev11', x: 424, y: 144, label: '~Q',
  //       },
  //       {
  //         type: 'Toggle', id: 'dev12', x: 72, y: 64, label: 'Toggle',
  //       },
  //       {
  //         type: 'PushOn', id: 'dev13', x: 72, y: 112, label: 'PushOn',
  //       },
  //       {
  //         type: 'Toggle', id: 'dev14', x: 72, y: 160, label: 'Toggle',
  //       },
  //       {
  //         type: 'DC', id: 'dev15', x: 24, y: 112, label: 'DC',
  //       },
  //     ],
  //     connectors: [
  //       { from: 'dev0.in0', to: 'dev2.out0' },
  //       { from: 'dev0.in1', to: 'dev3.out0' },
  //       { from: 'dev1.in0', to: 'dev4.out0' },
  //       { from: 'dev1.in1', to: 'dev5.out0' },
  //       { from: 'dev2.in0', to: 'dev1.out1' },
  //       { from: 'dev2.in1', to: 'dev7.out0' },
  //       { from: 'dev2.in2', to: 'dev8.out0' },
  //       { from: 'dev3.in0', to: 'dev8.out0' },
  //       { from: 'dev3.in1', to: 'dev9.out0' },
  //       { from: 'dev3.in2', to: 'dev1.out0' },
  //       { from: 'dev4.in0', to: 'dev6.out0' },
  //       { from: 'dev4.in1', to: 'dev0.out0' },
  //       { from: 'dev5.in0', to: 'dev0.out1' },
  //       { from: 'dev5.in1', to: 'dev6.out0' },
  //       { from: 'dev6.in0', to: 'dev8.out0' },
  //       { from: 'dev7.in0', to: 'dev12.out0' },
  //       { from: 'dev8.in0', to: 'dev13.out0' },
  //       { from: 'dev9.in0', to: 'dev14.out0' },
  //       { from: 'dev10.in0', to: 'dev1.out0' },
  //       { from: 'dev11.in0', to: 'dev1.out1' },
  //       { from: 'dev12.in0', to: 'dev15.out0' },
  //       { from: 'dev13.in0', to: 'dev15.out0' },
  //       { from: 'dev14.in0', to: 'dev15.out0' },
  //     ],
  //   });

  // simcir.registerDevice('T-FF',
  //   {
  //     width: 320,
  //     height: 160,
  //     showToolbox: false,
  //     toolbox: [
  //     ],
  //     devices: [
  //       {
  //         type: 'JK-FF', id: 'dev0', x: 168, y: 48, label: 'JK-FF',
  //       },
  //       {
  //         type: 'In', id: 'dev1', x: 120, y: 32, label: 'T',
  //       },
  //       {
  //         type: 'In', id: 'dev2', x: 120, y: 80, label: 'CLK',
  //       },
  //       {
  //         type: 'Out', id: 'dev3', x: 248, y: 32, label: 'Q',
  //       },
  //       {
  //         type: 'Out', id: 'dev4', x: 248, y: 80, label: '~Q',
  //       },
  //       {
  //         type: 'Toggle', id: 'dev5', x: 72, y: 32, label: 'Toggle',
  //       },
  //       {
  //         type: 'PushOn', id: 'dev6', x: 72, y: 80, label: 'PushOn',
  //       },
  //       {
  //         type: 'DC', id: 'dev7', x: 24, y: 56, label: 'DC',
  //       },
  //     ],
  //     connectors: [
  //       { from: 'dev0.in0', to: 'dev1.out0' },
  //       { from: 'dev0.in1', to: 'dev2.out0' },
  //       { from: 'dev0.in2', to: 'dev1.out0' },
  //       { from: 'dev1.in0', to: 'dev5.out0' },
  //       { from: 'dev2.in0', to: 'dev6.out0' },
  //       { from: 'dev3.in0', to: 'dev0.out0' },
  //       { from: 'dev4.in0', to: 'dev0.out1' },
  //       { from: 'dev5.in0', to: 'dev7.out0' },
  //       { from: 'dev6.in0', to: 'dev7.out0' },
  //     ],
  //   });

  // simcir.registerDevice('D-FF',
  //   {
  //     width: 540,
  //     height: 200,
  //     showToolbox: false,
  //     toolbox: [
  //     ],
  //     devices: [
  //       {
  //         type: 'In', id: 'dev0', x: 128, y: 24, label: 'D',
  //       },
  //       {
  //         type: 'In', id: 'dev1', x: 168, y: 128, label: 'CLK',
  //       },
  //       {
  //         type: 'NOT', id: 'dev2', x: 176, y: 64, label: 'NOT',
  //       },
  //       {
  //         type: 'NAND', id: 'dev3', x: 224, y: 32, label: 'NAND',
  //       },
  //       {
  //         type: 'NAND', id: 'dev4', x: 224, y: 96, label: 'NAND',
  //       },
  //       {
  //         type: 'RS-FF', id: 'dev5', x: 272, y: 64, label: 'RS-FF',
  //       },
  //       {
  //         type: 'NOT', id: 'dev6', x: 296, y: 128, label: 'NOT',
  //       },
  //       {
  //         type: 'NAND', id: 'dev7', x: 352, y: 32, label: 'NAND',
  //       },
  //       {
  //         type: 'NAND', id: 'dev8', x: 352, y: 96, label: 'NAND',
  //       },
  //       {
  //         type: 'RS-FF', id: 'dev9', x: 400, y: 64, label: 'RS-FF',
  //       },
  //       {
  //         type: 'Out', id: 'dev10', x: 480, y: 32, label: 'Q',
  //       },
  //       {
  //         type: 'Out', id: 'dev11', x: 480, y: 96, label: '~Q',
  //       },
  //       {
  //         type: 'Toggle', id: 'dev12', x: 80, y: 24, label: 'Toggle',
  //       },
  //       {
  //         type: 'PushOn', id: 'dev13', x: 80, y: 128, label: 'PushOn',
  //       },
  //       {
  //         type: 'DC', id: 'dev14', x: 32, y: 72, label: 'DC',
  //       },
  //     ],
  //     connectors: [
  //       { from: 'dev0.in0', to: 'dev12.out0' },
  //       { from: 'dev1.in0', to: 'dev13.out0' },
  //       { from: 'dev2.in0', to: 'dev0.out0' },
  //       { from: 'dev3.in0', to: 'dev0.out0' },
  //       { from: 'dev3.in1', to: 'dev1.out0' },
  //       { from: 'dev4.in0', to: 'dev1.out0' },
  //       { from: 'dev4.in1', to: 'dev2.out0' },
  //       { from: 'dev5.in0', to: 'dev3.out0' },
  //       { from: 'dev5.in1', to: 'dev4.out0' },
  //       { from: 'dev6.in0', to: 'dev1.out0' },
  //       { from: 'dev7.in0', to: 'dev5.out0' },
  //       { from: 'dev7.in1', to: 'dev6.out0' },
  //       { from: 'dev8.in0', to: 'dev6.out0' },
  //       { from: 'dev8.in1', to: 'dev5.out1' },
  //       { from: 'dev9.in0', to: 'dev7.out0' },
  //       { from: 'dev9.in1', to: 'dev8.out0' },
  //       { from: 'dev10.in0', to: 'dev9.out0' },
  //       { from: 'dev11.in0', to: 'dev9.out1' },
  //       { from: 'dev12.in0', to: 'dev14.out0' },
  //       { from: 'dev13.in0', to: 'dev14.out0' },
  //     ],
  //   });

  // simcir.registerDevice('8bitCounter',
  //   {
  //     width: 320,
  //     height: 420,
  //     showToolbox: false,
  //     toolbox: [
  //     ],
  //     devices: [
  //       {
  //         type: 'T-FF', id: 'dev0', x: 184, y: 16, label: 'T-FF',
  //       },
  //       {
  //         type: 'T-FF', id: 'dev1', x: 184, y: 64, label: 'T-FF',
  //       },
  //       {
  //         type: 'T-FF', id: 'dev2', x: 184, y: 112, label: 'T-FF',
  //       },
  //       {
  //         type: 'T-FF', id: 'dev3', x: 184, y: 160, label: 'T-FF',
  //       },
  //       {
  //         type: 'T-FF', id: 'dev4', x: 184, y: 208, label: 'T-FF',
  //       },
  //       {
  //         type: 'T-FF', id: 'dev5', x: 184, y: 256, label: 'T-FF',
  //       },
  //       {
  //         type: 'T-FF', id: 'dev6', x: 184, y: 304, label: 'T-FF',
  //       },
  //       {
  //         type: 'T-FF', id: 'dev7', x: 184, y: 352, label: 'T-FF',
  //       },
  //       {
  //         type: 'Out', id: 'dev8', x: 264, y: 16, label: 'D0',
  //       },
  //       {
  //         type: 'Out', id: 'dev9', x: 264, y: 64, label: 'D1',
  //       },
  //       {
  //         type: 'Out', id: 'dev10', x: 264, y: 112, label: 'D2',
  //       },
  //       {
  //         type: 'Out', id: 'dev11', x: 264, y: 160, label: 'D3',
  //       },
  //       {
  //         type: 'Out', id: 'dev12', x: 264, y: 208, label: 'D4',
  //       },
  //       {
  //         type: 'Out', id: 'dev13', x: 264, y: 256, label: 'D5',
  //       },
  //       {
  //         type: 'Out', id: 'dev14', x: 264, y: 304, label: 'D6',
  //       },
  //       {
  //         type: 'Out', id: 'dev15', x: 264, y: 352, label: 'D7',
  //       },
  //       {
  //         type: 'In', id: 'dev16', x: 120, y: 16, label: 'T',
  //       },
  //       {
  //         type: 'In', id: 'dev17', x: 120, y: 112, label: 'CLK',
  //       },
  //       {
  //         type: 'PushOn', id: 'dev18', x: 72, y: 112, label: 'PushOn',
  //       },
  //       {
  //         type: 'DC', id: 'dev19', x: 24, y: 16, label: 'DC',
  //       },
  //       {
  //         type: 'Toggle', id: 'dev20', x: 72, y: 16, label: 'Toggle',
  //       },
  //     ],
  //     connectors: [
  //       { from: 'dev0.in0', to: 'dev16.out0' },
  //       { from: 'dev0.in1', to: 'dev17.out0' },
  //       { from: 'dev1.in0', to: 'dev16.out0' },
  //       { from: 'dev1.in1', to: 'dev0.out0' },
  //       { from: 'dev2.in0', to: 'dev16.out0' },
  //       { from: 'dev2.in1', to: 'dev1.out0' },
  //       { from: 'dev3.in0', to: 'dev16.out0' },
  //       { from: 'dev3.in1', to: 'dev2.out0' },
  //       { from: 'dev4.in0', to: 'dev16.out0' },
  //       { from: 'dev4.in1', to: 'dev3.out0' },
  //       { from: 'dev5.in0', to: 'dev16.out0' },
  //       { from: 'dev5.in1', to: 'dev4.out0' },
  //       { from: 'dev6.in0', to: 'dev16.out0' },
  //       { from: 'dev6.in1', to: 'dev5.out0' },
  //       { from: 'dev7.in0', to: 'dev16.out0' },
  //       { from: 'dev7.in1', to: 'dev6.out0' },
  //       { from: 'dev8.in0', to: 'dev0.out0' },
  //       { from: 'dev9.in0', to: 'dev1.out0' },
  //       { from: 'dev10.in0', to: 'dev2.out0' },
  //       { from: 'dev11.in0', to: 'dev3.out0' },
  //       { from: 'dev12.in0', to: 'dev4.out0' },
  //       { from: 'dev13.in0', to: 'dev5.out0' },
  //       { from: 'dev14.in0', to: 'dev6.out0' },
  //       { from: 'dev15.in0', to: 'dev7.out0' },
  //       { from: 'dev16.in0', to: 'dev20.out0' },
  //       { from: 'dev17.in0', to: 'dev18.out0' },
  //       { from: 'dev18.in0', to: 'dev19.out0' },
  //       { from: 'dev20.in0', to: 'dev19.out0' },
  //     ],
  //   });

  // simcir.registerDevice('HalfAdder',
  //   {
  //     width: 320,
  //     height: 160,
  //     showToolbox: false,
  //     toolbox: [
  //     ],
  //     devices: [
  //       {
  //         type: 'Toggle', id: 'dev0', x: 96, y: 80, label: 'Toggle',
  //       },
  //       {
  //         type: 'DC', id: 'dev1', x: 48, y: 56, label: 'DC',
  //       },
  //       {
  //         type: 'AND', id: 'dev2', x: 192, y: 80, label: 'AND',
  //       },
  //       {
  //         type: 'XOR', id: 'dev3', x: 192, y: 32, label: 'XOR',
  //       },
  //       {
  //         type: 'In', id: 'dev4', x: 144, y: 32, label: 'A',
  //       },
  //       {
  //         type: 'In', id: 'dev5', x: 144, y: 80, label: 'B',
  //       },
  //       {
  //         type: 'Out', id: 'dev6', x: 240, y: 32, label: 'S',
  //       },
  //       {
  //         type: 'Out', id: 'dev7', x: 240, y: 80, label: 'C',
  //       },
  //       {
  //         type: 'Toggle', id: 'dev8', x: 96, y: 32, label: 'Toggle',
  //       },
  //     ],
  //     connectors: [
  //       { from: 'dev0.in0', to: 'dev1.out0' },
  //       { from: 'dev2.in0', to: 'dev4.out0' },
  //       { from: 'dev2.in1', to: 'dev5.out0' },
  //       { from: 'dev3.in0', to: 'dev4.out0' },
  //       { from: 'dev3.in1', to: 'dev5.out0' },
  //       { from: 'dev4.in0', to: 'dev8.out0' },
  //       { from: 'dev5.in0', to: 'dev0.out0' },
  //       { from: 'dev6.in0', to: 'dev3.out0' },
  //       { from: 'dev7.in0', to: 'dev2.out0' },
  //       { from: 'dev8.in0', to: 'dev1.out0' },
  //     ],
  //   });

  // simcir.registerDevice('FullAdder',
  //   {
  //     width: 440,
  //     height: 200,
  //     showToolbox: false,
  //     toolbox: [
  //     ],
  //     devices: [
  //       {
  //         type: 'In', id: 'dev0', x: 120, y: 32, label: 'Cin',
  //       },
  //       {
  //         type: 'In', id: 'dev1', x: 120, y: 80, label: 'A',
  //       },
  //       {
  //         type: 'In', id: 'dev2', x: 120, y: 128, label: 'B',
  //       },
  //       {
  //         type: 'Toggle', id: 'dev3', x: 72, y: 32, label: 'Toggle',
  //       },
  //       {
  //         type: 'Toggle', id: 'dev4', x: 72, y: 80, label: 'Toggle',
  //       },
  //       {
  //         type: 'Toggle', id: 'dev5', x: 72, y: 128, label: 'Toggle',
  //       },
  //       {
  //         type: 'DC', id: 'dev6', x: 24, y: 80, label: 'DC',
  //       },
  //       {
  //         type: 'HalfAdder', id: 'dev7', x: 168, y: 104, label: 'HalfAdder',
  //       },
  //       {
  //         type: 'HalfAdder', id: 'dev8', x: 248, y: 56, label: 'HalfAdder',
  //       },
  //       {
  //         type: 'OR', id: 'dev9', x: 328, y: 104, label: 'OR',
  //       },
  //       {
  //         type: 'Out', id: 'dev10', x: 376, y: 104, label: 'Cout',
  //       },
  //       {
  //         type: 'Out', id: 'dev11', x: 376, y: 48, label: 'S',
  //       },
  //     ],
  //     connectors: [
  //       { from: 'dev0.in0', to: 'dev3.out0' },
  //       { from: 'dev1.in0', to: 'dev4.out0' },
  //       { from: 'dev2.in0', to: 'dev5.out0' },
  //       { from: 'dev3.in0', to: 'dev6.out0' },
  //       { from: 'dev4.in0', to: 'dev6.out0' },
  //       { from: 'dev5.in0', to: 'dev6.out0' },
  //       { from: 'dev7.in0', to: 'dev1.out0' },
  //       { from: 'dev7.in1', to: 'dev2.out0' },
  //       { from: 'dev8.in0', to: 'dev0.out0' },
  //       { from: 'dev8.in1', to: 'dev7.out0' },
  //       { from: 'dev9.in0', to: 'dev8.out1' },
  //       { from: 'dev9.in1', to: 'dev7.out1' },
  //       { from: 'dev10.in0', to: 'dev9.out0' },
  //       { from: 'dev11.in0', to: 'dev8.out0' },
  //     ],
  //   });

  // simcir.registerDevice('4bitAdder',
  //   {
  //     width: 280,
  //     height: 480,
  //     showToolbox: false,
  //     toolbox: [
  //     ],
  //     devices: [
  //       {
  //         type: 'FullAdder', id: 'dev0', x: 120, y: 72, label: 'FullAdder',
  //       },
  //       {
  //         type: 'FullAdder', id: 'dev1', x: 120, y: 136, label: 'FullAdder',
  //       },
  //       {
  //         type: 'FullAdder', id: 'dev2', x: 120, y: 200, label: 'FullAdder',
  //       },
  //       {
  //         type: 'FullAdder', id: 'dev3', x: 120, y: 264, label: 'FullAdder',
  //       },
  //       {
  //         type: 'In', id: 'dev4', x: 40, y: 80, label: 'A0',
  //       },
  //       {
  //         type: 'In', id: 'dev5', x: 40, y: 128, label: 'A1',
  //       },
  //       {
  //         type: 'In', id: 'dev6', x: 40, y: 176, label: 'A2',
  //       },
  //       {
  //         type: 'In', id: 'dev7', x: 40, y: 224, label: 'A3',
  //       },
  //       {
  //         type: 'In', id: 'dev8', x: 40, y: 272, label: 'B0',
  //       },
  //       {
  //         type: 'In', id: 'dev9', x: 40, y: 320, label: 'B1',
  //       },
  //       {
  //         type: 'In', id: 'dev10', x: 40, y: 368, label: 'B2',
  //       },
  //       {
  //         type: 'In', id: 'dev11', x: 40, y: 416, label: 'B3',
  //       },
  //       {
  //         type: 'Out', id: 'dev12', x: 200, y: 72, label: 'S0',
  //       },
  //       {
  //         type: 'Out', id: 'dev13', x: 200, y: 120, label: 'S1',
  //       },
  //       {
  //         type: 'Out', id: 'dev14', x: 200, y: 168, label: 'S2',
  //       },
  //       {
  //         type: 'Out', id: 'dev15', x: 200, y: 216, label: 'S3',
  //       },
  //       {
  //         type: 'Out', id: 'dev16', x: 200, y: 280, label: 'Cout',
  //       },
  //       {
  //         type: 'In', id: 'dev17', x: 40, y: 24, label: 'Cin',
  //       },
  //     ],
  //     connectors: [
  //       { from: 'dev0.in0', to: 'dev17.out0' },
  //       { from: 'dev0.in1', to: 'dev4.out0' },
  //       { from: 'dev0.in2', to: 'dev8.out0' },
  //       { from: 'dev1.in0', to: 'dev0.out1' },
  //       { from: 'dev1.in1', to: 'dev5.out0' },
  //       { from: 'dev1.in2', to: 'dev9.out0' },
  //       { from: 'dev2.in0', to: 'dev1.out1' },
  //       { from: 'dev2.in1', to: 'dev6.out0' },
  //       { from: 'dev2.in2', to: 'dev10.out0' },
  //       { from: 'dev3.in0', to: 'dev2.out1' },
  //       { from: 'dev3.in1', to: 'dev7.out0' },
  //       { from: 'dev3.in2', to: 'dev11.out0' },
  //       { from: 'dev12.in0', to: 'dev0.out0' },
  //       { from: 'dev13.in0', to: 'dev1.out0' },
  //       { from: 'dev14.in0', to: 'dev2.out0' },
  //       { from: 'dev15.in0', to: 'dev3.out0' },
  //       { from: 'dev16.in0', to: 'dev3.out1' },
  //     ],
  //   });

  // simcir.registerDevice('2to4BinaryDecoder',
  //   {
  //     width: 400,
  //     height: 240,
  //     showToolbox: false,
  //     toolbox: [
  //     ],
  //     devices: [
  //       {
  //         type: 'AND', numInputs: 3, id: 'dev0', x: 280, y: 24, label: 'AND',
  //       },
  //       {
  //         type: 'AND', numInputs: 3, id: 'dev1', x: 280, y: 72, label: 'AND',
  //       },
  //       {
  //         type: 'AND', numInputs: 3, id: 'dev2', x: 280, y: 120, label: 'AND',
  //       },
  //       {
  //         type: 'NOT', id: 'dev3', x: 192, y: 48, label: 'NOT',
  //       },
  //       {
  //         type: 'AND', numInputs: 3, id: 'dev4', x: 280, y: 168, label: 'AND',
  //       },
  //       {
  //         type: 'NOT', id: 'dev5', x: 192, y: 96, label: 'NOT',
  //       },
  //       {
  //         type: 'In', id: 'dev6', x: 192, y: 176, label: 'OE',
  //       },
  //       {
  //         type: 'In', id: 'dev7', x: 128, y: 48, label: 'D0',
  //       },
  //       {
  //         type: 'In', id: 'dev8', x: 128, y: 96, label: 'D1',
  //       },
  //       {
  //         type: 'Toggle', id: 'dev9', x: 80, y: 48, label: 'Toggle',
  //       },
  //       {
  //         type: 'Toggle', id: 'dev10', x: 80, y: 96, label: 'Toggle',
  //       },
  //       {
  //         type: 'DC', id: 'dev11', x: 32, y: 96, label: 'DC',
  //       },
  //       {
  //         type: 'Out', id: 'dev12', x: 328, y: 24, label: 'A0',
  //       },
  //       {
  //         type: 'Out', id: 'dev13', x: 328, y: 72, label: 'A1',
  //       },
  //       {
  //         type: 'Out', id: 'dev14', x: 328, y: 120, label: 'A2',
  //       },
  //       {
  //         type: 'Out', id: 'dev15', x: 328, y: 168, label: 'A3',
  //       },
  //       {
  //         type: 'Toggle', id: 'dev16', x: 80, y: 144, label: 'Toggle',
  //       },
  //     ],
  //     connectors: [
  //       { from: 'dev0.in0', to: 'dev3.out0' },
  //       { from: 'dev0.in1', to: 'dev5.out0' },
  //       { from: 'dev0.in2', to: 'dev6.out0' },
  //       { from: 'dev1.in0', to: 'dev7.out0' },
  //       { from: 'dev1.in1', to: 'dev5.out0' },
  //       { from: 'dev1.in2', to: 'dev6.out0' },
  //       { from: 'dev2.in0', to: 'dev3.out0' },
  //       { from: 'dev2.in1', to: 'dev8.out0' },
  //       { from: 'dev2.in2', to: 'dev6.out0' },
  //       { from: 'dev3.in0', to: 'dev7.out0' },
  //       { from: 'dev4.in0', to: 'dev7.out0' },
  //       { from: 'dev4.in1', to: 'dev8.out0' },
  //       { from: 'dev4.in2', to: 'dev6.out0' },
  //       { from: 'dev5.in0', to: 'dev8.out0' },
  //       { from: 'dev6.in0', to: 'dev16.out0' },
  //       { from: 'dev7.in0', to: 'dev9.out0' },
  //       { from: 'dev8.in0', to: 'dev10.out0' },
  //       { from: 'dev9.in0', to: 'dev11.out0' },
  //       { from: 'dev10.in0', to: 'dev11.out0' },
  //       { from: 'dev12.in0', to: 'dev0.out0' },
  //       { from: 'dev13.in0', to: 'dev1.out0' },
  //       { from: 'dev14.in0', to: 'dev2.out0' },
  //       { from: 'dev15.in0', to: 'dev4.out0' },
  //       { from: 'dev16.in0', to: 'dev11.out0' },
  //     ],
  //   });

  // simcir.registerDevice('3to8BinaryDecoder',
  //   {
  //     width: 360,
  //     height: 440,
  //     showToolbox: false,
  //     toolbox: [
  //     ],
  //     devices: [
  //       {
  //         type: 'In', id: 'dev0', x: 24, y: 144, label: 'D0',
  //       },
  //       {
  //         type: 'In', id: 'dev1', x: 24, y: 192, label: 'D1',
  //       },
  //       {
  //         type: 'In', id: 'dev2', x: 24, y: 240, label: 'D2',
  //       },
  //       {
  //         type: 'In', id: 'dev3', x: 24, y: 304, label: 'OE',
  //       },
  //       {
  //         type: 'NOT', id: 'dev4', x: 72, y: 240, label: 'NOT',
  //       },
  //       {
  //         type: 'AND', id: 'dev5', x: 120, y: 248, label: 'AND',
  //       },
  //       {
  //         type: 'AND', id: 'dev6', x: 120, y: 296, label: 'AND',
  //       },
  //       {
  //         type: '2to4BinaryDecoder', id: 'dev7', x: 184, y: 144, label: '2to4BinaryDecoder',
  //       },
  //       {
  //         type: '2to4BinaryDecoder', id: 'dev8', x: 184, y: 224, label: '2to4BinaryDecoder',
  //       },
  //       {
  //         type: 'Out', id: 'dev9', x: 296, y: 32, label: 'A0',
  //       },
  //       {
  //         type: 'Out', id: 'dev10', x: 296, y: 80, label: 'A1',
  //       },
  //       {
  //         type: 'Out', id: 'dev11', x: 296, y: 128, label: 'A2',
  //       },
  //       {
  //         type: 'Out', id: 'dev12', x: 296, y: 176, label: 'A3',
  //       },
  //       {
  //         type: 'Out', id: 'dev13', x: 296, y: 224, label: 'A4',
  //       },
  //       {
  //         type: 'Out', id: 'dev14', x: 296, y: 272, label: 'A5',
  //       },
  //       {
  //         type: 'Out', id: 'dev15', x: 296, y: 320, label: 'A6',
  //       },
  //       {
  //         type: 'Out', id: 'dev16', x: 296, y: 368, label: 'A7',
  //       },
  //     ],
  //     connectors: [
  //       { from: 'dev4.in0', to: 'dev2.out0' },
  //       { from: 'dev5.in0', to: 'dev4.out0' },
  //       { from: 'dev5.in1', to: 'dev3.out0' },
  //       { from: 'dev6.in0', to: 'dev2.out0' },
  //       { from: 'dev6.in1', to: 'dev3.out0' },
  //       { from: 'dev7.in0', to: 'dev0.out0' },
  //       { from: 'dev7.in1', to: 'dev1.out0' },
  //       { from: 'dev7.in2', to: 'dev5.out0' },
  //       { from: 'dev8.in0', to: 'dev0.out0' },
  //       { from: 'dev8.in1', to: 'dev1.out0' },
  //       { from: 'dev8.in2', to: 'dev6.out0' },
  //       { from: 'dev9.in0', to: 'dev7.out0' },
  //       { from: 'dev10.in0', to: 'dev7.out1' },
  //       { from: 'dev11.in0', to: 'dev7.out2' },
  //       { from: 'dev12.in0', to: 'dev7.out3' },
  //       { from: 'dev13.in0', to: 'dev8.out0' },
  //       { from: 'dev14.in0', to: 'dev8.out1' },
  //       { from: 'dev15.in0', to: 'dev8.out2' },
  //       { from: 'dev16.in0', to: 'dev8.out3' },
  //     ],
  //   });

  // simcir.registerDevice('4to16BinaryDecoder',
  //   {
  //     width: 440,
  //     height: 360,
  //     showToolbox: false,
  //     toolbox: [
  //     ],
  //     devices: [
  //       {
  //         type: 'In', id: 'dev0', x: 32, y: 56, label: 'D0',
  //       },
  //       {
  //         type: 'In', id: 'dev1', x: 32, y: 104, label: 'D1',
  //       },
  //       {
  //         type: 'In', id: 'dev2', x: 32, y: 152, label: 'D2',
  //       },
  //       {
  //         type: 'In', id: 'dev3', x: 32, y: 200, label: 'D3',
  //       },
  //       {
  //         type: 'In', id: 'dev4', x: 32, y: 264, label: 'OE',
  //       },
  //       {
  //         type: 'NOT', id: 'dev5', x: 80, y: 200, label: 'NOT',
  //       },
  //       {
  //         type: 'AND', id: 'dev6', x: 136, y: 208, label: 'AND',
  //       },
  //       {
  //         type: 'AND', id: 'dev7', x: 136, y: 256, label: 'AND',
  //       },
  //       {
  //         type: '3to8BinaryDecoder', id: 'dev8', x: 208, y: 32, label: '3to8BinaryDecoder',
  //       },
  //       {
  //         type: '3to8BinaryDecoder', id: 'dev9', x: 208, y: 184, label: '3to8BinaryDecoder',
  //       },
  //       {
  //         type: 'BusOut', id: 'dev10', x: 320, y: 88, label: 'BusOut',
  //       },
  //       {
  //         type: 'BusOut', id: 'dev11', x: 320, y: 184, label: 'BusOut',
  //       },
  //       {
  //         type: 'Out', id: 'dev12', x: 376, y: 128, label: 'A0',
  //       },
  //       {
  //         type: 'Out', id: 'dev13', x: 376, y: 184, label: 'A1',
  //       },
  //     ],
  //     connectors: [
  //       { from: 'dev5.in0', to: 'dev3.out0' },
  //       { from: 'dev6.in0', to: 'dev5.out0' },
  //       { from: 'dev6.in1', to: 'dev4.out0' },
  //       { from: 'dev7.in0', to: 'dev3.out0' },
  //       { from: 'dev7.in1', to: 'dev4.out0' },
  //       { from: 'dev8.in0', to: 'dev0.out0' },
  //       { from: 'dev8.in1', to: 'dev1.out0' },
  //       { from: 'dev8.in2', to: 'dev2.out0' },
  //       { from: 'dev8.in3', to: 'dev6.out0' },
  //       { from: 'dev9.in0', to: 'dev0.out0' },
  //       { from: 'dev9.in1', to: 'dev1.out0' },
  //       { from: 'dev9.in2', to: 'dev2.out0' },
  //       { from: 'dev9.in3', to: 'dev7.out0' },
  //       { from: 'dev10.in0', to: 'dev8.out0' },
  //       { from: 'dev10.in1', to: 'dev8.out1' },
  //       { from: 'dev10.in2', to: 'dev8.out2' },
  //       { from: 'dev10.in3', to: 'dev8.out3' },
  //       { from: 'dev10.in4', to: 'dev8.out4' },
  //       { from: 'dev10.in5', to: 'dev8.out5' },
  //       { from: 'dev10.in6', to: 'dev8.out6' },
  //       { from: 'dev10.in7', to: 'dev8.out7' },
  //       { from: 'dev11.in0', to: 'dev9.out0' },
  //       { from: 'dev11.in1', to: 'dev9.out1' },
  //       { from: 'dev11.in2', to: 'dev9.out2' },
  //       { from: 'dev11.in3', to: 'dev9.out3' },
  //       { from: 'dev11.in4', to: 'dev9.out4' },
  //       { from: 'dev11.in5', to: 'dev9.out5' },
  //       { from: 'dev11.in6', to: 'dev9.out6' },
  //       { from: 'dev11.in7', to: 'dev9.out7' },
  //       { from: 'dev12.in0', to: 'dev10.out0' },
  //       { from: 'dev13.in0', to: 'dev11.out0' },
  //     ],
  //   });
}
