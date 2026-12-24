import { Option, Schema } from 'effect'
import { randomUUID } from 'expo-crypto'
import { File, Paths } from 'expo-file-system'
import { create } from 'zustand'

export const MAX_CONTACTS = 5

const Contacts = Schema.Array(
  Schema.Struct({
    id: Schema.String,
    name: Schema.String,
    phone: Schema.String,
    email: Schema.optionalKey(Schema.String),
  })
)

export type SosContact = (typeof Contacts.Type)[number]

const decodeContacts = Schema.decodeUnknownOption(
  Schema.fromJsonString(Contacts)
)

const contactsFile = () => new File(Paths.document, 'sos-contacts.txt')

const savedContacts = (): readonly SosContact[] => {
  const file = contactsFile()
  if (!file.exists) return []
  return Option.getOrElse(decodeContacts(file.textSync()), () => [])
}

export const useSosContacts = create(() => ({ contacts: savedContacts() }))

export const addContact = (contact: Omit<SosContact, 'id'>) =>
  save([
    ...useSosContacts.getState().contacts,
    { id: randomUUID(), ...contact },
  ])

export const removeContact = (id: string) =>
  save(
    useSosContacts.getState().contacts.filter((contact) => contact.id !== id)
  )

const save = async (contacts: readonly SosContact[]) => {
  await contactsFile().write(JSON.stringify(contacts))
  useSosContacts.setState({ contacts })
}
