export const mapOrder = (originalArray, orderArray, key) => {
  if (!originalArray || !orderArray || !key) return []
  // return [...originalArray].sort((a, b) => {orderArray.indexOf(a[key]) - orderArray.indexOf(b[key])})
  const clonedArray = [...originalArray]
  const orderedArray = clonedArray.sort((a, b) => {
    const A = orderArray.indexOf(a[key])
    const B = orderArray.indexOf(b[key])
    return A - B
  })
  return orderedArray
}