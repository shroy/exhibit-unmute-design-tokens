// Original Unmute registrations. Run relative to design/ to preserve source paths.
const StyleDictionary = require('style-dictionary')
process.chdir(__dirname)

StyleDictionary.registerTransform({
  type: 'value',
  transitive: true,
  name: 'color/hsl-alpha',
  matcher: function (token) {
    const { filePath, attributes } = token

    if(!attributes?.category) return false

    return attributes.category === 'color' && filePath !== 'tokens/color/base.json';
  },
  transformer: function (token) {
    return token.value.slice(4).split(")")[0]
  }
});

StyleDictionary.registerFilter({
  name: 'onlyScreens',
  matcher: function (token) {
    return token.attributes?.category === 'screens'
  }
});

StyleDictionary.registerFilter({
  name: 'exceptScreens',
  matcher: function (token) {
    return token.attributes?.category !== 'screens'
  }
});

StyleDictionary.registerFilter({
  name: 'onlyColors',
  matcher: function (token) {
    return token.attributes?.category === 'color'
  }
});

StyleDictionary.registerFilter({
  name: 'onlySizes',
  matcher: function (token) {
    return token.attributes?.category === 'size'
  }
});

// APPLY THE CONFIGURATION
// IMPORTANT: the registration of custom transforms
// needs to be done _before_ applying the configuration
const styleDictionary = StyleDictionary.extend(__dirname + '/config.json');


// FINALLY, BUILD ALL THE PLATFORMS
styleDictionary.buildAllPlatforms();
