export const esSos = {
  title: 'SOS',
  entryHint: 'Avisa a tus contactos dónde estás si algo pasa',
  open: 'SOS: pedir ayuda',
  alertTitle: 'Pide ayuda',
  alertHint:
    'Abre un mensaje de texto con tu ubicación para tus contactos. Tú lo envías. No necesita datos, pero sí señal de celular.',
  noContactsHint:
    'Agrega a quién avisar y tendrás un mensaje con tu ubicación a un toque.',
  alert: 'Avisar a mis contactos',
  alertError: 'Este celular no puede enviar mensajes de texto.',
  call: (number: string) => `Llamar al ${number}`,
  callError: (number: string) =>
    `No pudimos abrir el teléfono. Marca el ${number}.`,
  message: (url: string, at: string) =>
    `Necesito ayuda. Voy en moto y esta es mi ubicación (${at}): ${url}`,
  messageWithoutPosition:
    'Necesito ayuda. Voy en moto y mi celular no logra ubicarme. Llámame.',
  contacts: 'A quién avisar',
  privacy: 'Tus contactos solo se guardan en este celular.',
  privacyWithEmail:
    'Tus contactos se guardan en este celular. Si activas la detección de caídas, sus correos pasan por nuestro servidor solo para escribirles; no los guardamos ahí.',
  add: 'Agregar contacto',
  name: 'Nombre',
  phone: 'Celular',
  phoneHint: '+57 300 123 4567',
  email: 'Correo (opcional)',
  emailHint: 'Para avisarle si detectamos una caída',
  save: 'Guardar contacto',
  saveError: 'No pudimos guardar el contacto. Intenta de nuevo.',
  deleteTitle: (name: string) => `¿Quitar a ${name}?`,
}
