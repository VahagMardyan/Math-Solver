export const $ = id => document.getElementById(id)

export function node(tag, parent, text = '') {
  const element = document.createElement(tag)
  element.textContent = text
  parent.append(element)
  return element
}
