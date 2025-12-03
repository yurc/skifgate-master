const proxy = {}
const paths = [
  'api',
  'docs',
  'login',
  'reg',
  'logout',
  'pg',
  'waviot',
  'key_redis',
  'add_module',
  'set_access',
  'downloads',
  'pub',
  'cams',
  'upload',
  'rtsp',
  'jpeg',
]

paths.forEach((url) => {
  proxy[`/${url}`] = {
    target: 'https://enrgocon.com',
    // https: true,
    // secure: false,
    changeOrigin: true,
  }
})

module.exports = {
  lintOnSave: false,
  devServer: {
    proxy: {
      ...proxy,
      '/upload/': {
        target: 'https://lk.enrgocon.com',
        changeOrigin: true,
      },
      // '/ws': {
      //   target: 'wss://lk.enrgocon.com',
      //   ws: true,
      //   secure: false,
      // },
      // '/wu': {
      //   target: 'wss://lk.enrgocon.com',
      //   ws: true,
      //   secure: false,
      // },
    },
    client: {
      overlay: false,
    },
  },
  configureWebpack: {
    devtool: 'source-map',
  },
  assetsDir: 'static',
}
