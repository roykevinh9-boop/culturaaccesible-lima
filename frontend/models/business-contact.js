export const teamEmail='roykevinh9@gmail.com';
export function contactMessage({organization='',email='',message=''}={}) {
  return `Hola, equipo de CulturaAccesible Lima:\n\nOrganización: ${organization.trim()}\nCorreo de contacto: ${email.trim()}\n\n${message.trim()}\n\nGracias.`;
}
export function contactMailto(input) {
  return `mailto:${teamEmail}?subject=${encodeURIComponent('Consulta Business · '+(input.organization||'Mi organización').trim())}&body=${encodeURIComponent(contactMessage(input))}`;
}
