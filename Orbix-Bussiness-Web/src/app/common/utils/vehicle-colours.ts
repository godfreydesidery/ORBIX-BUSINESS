// The vehicle colours of the registration forms (Vehicle Register, Bond Zone), with the values they store,
// and a swatch to show beside each name.
export interface IVehicleColour { value : string, label : string, swatch : string }

export const VEHICLE_COLOURS : IVehicleColour[] = [
  { value: 'black', label: 'Black', swatch: '#000000' },
  { value: 'white', label: 'White', swatch: '#ffffff' },
  { value: 'red', label: 'Red', swatch: '#d32f2f' },
  { value: 'dark-blue', label: 'Dark Blue', swatch: '#1a237e' },
  { value: 'silver', label: 'Silver', swatch: '#c0c0c0' },
  { value: 'yellow', label: 'Yellow', swatch: '#fdd835' },
  { value: 'brown', label: 'Brown', swatch: '#795548' },
  { value: 'blue', label: 'Blue', swatch: '#1e88e5' },
  { value: 'green', label: 'Green', swatch: '#43a047' },
  { value: 'gray', label: 'Gray', swatch: '#9e9e9e' },
  { value: 'purple', label: 'Purple', swatch: '#8e24aa' },
  { value: 'pink', label: 'Pink', swatch: '#ec407a' },
  { value: 'snow', label: 'Snow', swatch: '#fffafa' },
  { value: 'gold', label: 'Gold', swatch: '#d4af37' },
  { value: 'orange', label: 'Orange', swatch: '#fb8c00' },
  { value: 'azul', label: 'Azul', swatch: '#007fff' },
  { value: 'tomato', label: 'Tomato', swatch: '#ff6347' },
  { value: 'multicolour', label: 'Multicolour', swatch: 'conic-gradient(#d32f2f, #fdd835, #43a047, #1e88e5, #8e24aa, #d32f2f)' },
]

function find(value : string | null | undefined) : IVehicleColour | undefined {
  const v = (value ?? '').trim().toLowerCase()
  return VEHICLE_COLOURS.find(c => c.value === v)
}

/** 'dark-blue' → 'Dark Blue'; a value not in the list is shown as it was saved */
export function colourLabel(value : string | null | undefined) : string {
  return find(value)?.label ?? (value ?? '')
}

export function colourSwatch(value : string | null | undefined) : string {
  return find(value)?.swatch ?? 'transparent'
}
