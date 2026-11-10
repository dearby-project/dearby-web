const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 서버의 `{id}` 자리는 UUID만 받는다. 아니면 서버는 400이라 묻지 않고 없는 것으로 본다 */
export const isUuid = (value: string) => UUID.test(value);
