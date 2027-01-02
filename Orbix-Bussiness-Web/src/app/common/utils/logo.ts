/**
 * The company logo as an image pdfmake can draw, or '' when there is none.
 * pdfmake reads only PNG and JPEG: anything else (no logo saved, which the API sends as null, or another format)
 * makes the whole document fail, and a print window opened for it stays blank. So the logo is used only when its
 * bytes are a PNG or a JPEG, as the maintenance invoice does on the server.
 */
export function logoDataUrl(base64 : unknown) : string {
  if (typeof base64 !== 'string') return ''
  const data = base64.trim()
  if (data.startsWith('iVBORw0KGgo')) return 'data:image/png;base64,' + data // PNG signature
  if (data.startsWith('/9j/')) return 'data:image/jpeg;base64,' + data       // JPEG signature
  return ''
}

/** PNG and JPEG only, the formats the printed documents can show */
export function isPrintableLogoFile(file : File | null | undefined) : boolean {
  return !!file && ['image/png', 'image/jpeg'].includes(file.type)
}
