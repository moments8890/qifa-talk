require 'chinese_convt'

module QifaTalk
  # Render the original Liquid first so filters, event ordering and links use source values.
  # Only the traditional edition gets converted scripts. No client-side dictionary is needed.
  class TraditionalEdition < Jekyll::Generator
    priority :low

    def generate(site)
      events = site.pages.find { |page| page.url == '/assets/newspaper/events.js' }
      scripts = { 'events.js' => events.content, 'edition.js' => File.read(site.in_source_dir('assets/newspaper/edition.js')) }
      scripts.each do |name, content|
        script = Jekyll::PageWithoutAFile.new(site, site.source, 'assets/newspaper/zh-hant', name)
        script.content = content
        script.data['lang'] = 'zh-Hant'
        site.pages << script
      end
    end

    # Keep URLs (including Chinese filenames) intact. Batch unique phrases so the
    # conversion library loads its context-sensitive dictionary once per build.
    TEXT = %r{(?:https?://|/qifa-talk/)[^\s"'<>]+|\p{Han}+}
    WORDING = {
      '聯繫我們' => '聯絡我們', '搜索' => '搜尋', '兩周' => '兩週', '群里' => '群裡',
      '系統里' => '系統裡', '群體里' => '群體裡', '規划' => '規劃', '黃仁勛' => '黃仁勳',
      '硅谷' => '矽谷', '着' => '著'
    }.freeze

    def self.render(site)
      pages = site.pages.select { |page| page.data['lang'] == 'zh-Hant' }
      phrases = pages.flat_map { |page| page.output.scan(TEXT) }.uniq.grep(/\A\p{Han}/)
      converted = Chinese.zh2tra(phrases.join("\n")).split("\n")
      raise 'Incomplete Traditional Chinese conversion' unless converted.size == phrases.size

      corrections = Regexp.union(WORDING.keys)
      words = phrases.zip(converted).to_h.transform_values { |phrase| phrase.gsub(corrections, WORDING) }
      convert = lambda do |text|
        text.gsub(TEXT) { |part| words.fetch(part, part) }.gsub(/(?<=[》」])里/, '裡')
      end
      pages.each do |page|
        page.output = convert.call(page.output).sub('<html lang="zh-CN">', '<html lang="zh-Hant">')
      end

      # Index both scripts on each edition without changing event URLs or poster names.
      aliases = site.data.fetch('newspaper').to_h do |event|
        text = [event[:name][0], event[:place][0]].join(' ')
        [event[:id], [text, convert.call(text)].uniq.join(' ')]
      end
      site.pages.select { |page| %w[/assets/newspaper/events.js /assets/newspaper/zh-hant/events.js].include?(page.url) }.each do |page|
        page.output << "\nwindow.qifaEdition.aliases = #{aliases.to_json};\n"
      end
    end
  end
end

Jekyll::Hooks.register :site, :post_render do |site|
  QifaTalk::TraditionalEdition.render(site)
end
