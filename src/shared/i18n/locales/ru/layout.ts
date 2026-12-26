import type { layout as en } from '../en/layout'
import type { Translation } from '../types'

export const layout: Translation<typeof en> = {
  nav: {
    label: 'Разделы',
    repositories: 'Репозитории',
    runs: 'Прогоны',
    audit: 'Аудит',
    analytics: 'Аналитика',
    playground: 'Песочница',
    settings: 'Настройки',
    review: 'Ревью',
  },
  expandMenu: 'Развернуть меню',
  collapseMenu: 'Свернуть меню',
  theme: {
    title: 'Тема',
    system: 'Как в системе',
    light: 'Светлая',
    dark: 'Тёмная',
  },
  docs: 'Документация',
  legal: {
    label: 'Правовая информация',
    impressum: 'Impressum',
    privacy: 'Политика конфиденциальности',
    terms: 'Условия использования',
    refund: 'Возврат и отмена',
    cookies: 'Политика cookie',
    withdrawal: 'Отказ от договора',
    dpa: 'Соглашение об обработке данных',
  },
  workspace: {
    title: 'Workspace',
    current: 'Workspace: {{name}}',
    installation: 'ID установки: {{id}}',
  },
  userMenu: {
    label: 'Меню пользователя',
    fallbackLogin: 'Пользователь',
    logout: 'Выйти',
    agentTokens: {
      title: 'Токены агента',
      empty: 'Активных токенов агента нет',
      expires: 'Действует до {{date}}',
      revoke: 'Отозвать',
      confirm: 'Отозвать этот токен агента?',
      cancel: 'Отмена',
      loadError: 'Не удалось загрузить токены агента',
      revokeError: 'Не удалось отозвать токен агента',
      retry: 'Повторить',
    },
  },
  routeError: {
    title: 'Произошла непредвиденная ошибка',
    fallbackMessage: 'Непредвиденная ошибка приложения',
    backToDashboard: 'Вернуться в панель управления',
  },
  rootError: {
    title: 'Произошла непредвиденная ошибка',
    description: 'Приложение остановилось из-за ошибки. Перезагрузите страницу, чтобы продолжить.',
    reload: 'Перезагрузить',
  },
  notFound: {
    title: 'Страница не найдена',
    description: 'Такого адреса в панели нет. Проверьте ссылку или откройте список репозиториев.',
    toRepositories: 'К репозиториям',
    availableWorkspaces: 'Или перейдите к доступным воркспейсам:',
  },
  routeOffline: 'Нет подключения к сети. Страница откроется, когда связь вернётся',
  networkOffline:
    'Нет подключения к сети. Загруженное остаётся на странице, остальное загрузится, когда связь вернётся',
}
