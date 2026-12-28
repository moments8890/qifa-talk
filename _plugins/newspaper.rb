require 'date'

module QifaTalk
  # Build the public edition from the same event pages used by Notion sync and translations.
  class Newspaper < Jekyll::Generator
    priority :lowest

    SECTIONS = { '/' => 'top', '/past/' => 'past', '/upcoming/' => 'upcoming', '/about/' => 'about', '/join/' => 'about' }.freeze
    FILMS = { 'F001' => 'All Quiet on the Western Front', 'F002' => 'Revolutionary Road' }.freeze

    def generate(site)
      @translator = Translator.new(site)
      @site = site
      @routes = SECTIONS.dup
      records = site.pages.filter_map do |page|
        next unless page.data['lang'] == 'zh' && (page.data['event_date'] || page.data['event_month'])
        next unless page.url.start_with?('/qifa-talk/past/', '/qifa-talk/upcoming/')
        event(page)
      end
      raise 'Duplicate event identifier' unless records.map { |e| e[:id] }.uniq.size == records.size

      site.data['newspaper'] = records.sort_by { |e| [e[:date] || e[:month], e[:id]] }.reverse
      site.pages.each do |page|
        key = @routes[page.data['chinese_url']]
        page.data['newspaper'] = key if key
      end
      # Preserve the old Game of Life bookmark until a real archive page occupies it.
      previous = '/qifa-talk/past/071.html'
      game = records.find { |entry| entry[:name].first == '游戏人间' }
      return if !game || @routes.key?(previous)

      { '' => '游戏人间', '/en' => 'Life as a Game', '/zh-hant' => '遊戲人間' }.each do |locale, label|
        url = "#{site.baseurl}#{locale}#{game[:route]}"
        redirect = Jekyll::PageWithoutAFile.new(site, site.source, "#{locale}/qifa-talk/past".delete_prefix('/'), '071.html')
        redirect.content = %(<meta charset="utf-8"><meta http-equiv="refresh" content="0;url=#{url}"><a href="#{url}">#{label}</a>)
        site.pages << redirect
      end
    end

    def pair(text)
      [text.to_s, @translator.translate(text)]
    end

    def hours(text)
      match = text.to_s.match(%r{^\d+/\d+/\d+[^\d]*(\d{1,2}(?::\d{2})?)\s*[-–]\s*(\d{1,2}(?::\d{2})?)\s*(am|pm)?}i)
      return '' unless match
      match.captures.first(2).map do |clock|
        hour, minute = clock.split(':').map(&:to_i)
        hour = hour % 12 + (match[3].downcase == 'pm' ? 12 : 0) if match[3]
        format('%02d:%02d', hour, minute || 0)
      end.join('–')
    end

    def event(page)
      fields = page.data
      number = page.basename[/\d+/]
      id = page.basename.match?(/^\d+$/) ? number : "F#{number}"
      @routes[page.url] = "issue-#{id}"
      name = pair(fields['title'].sub(/^.*?\d+\.\s*/, ''))
      name[1] = FILMS[id] if FILMS.key?(id)
      kind = fields['event_type'].to_s
      group = case kind
              when /电影/ then 'film'
              when /体验/ then 'walk'
              when /辩论/ then 'debate'
              else 'talk'
              end
      image = "#{id}.jpg"
      poster = fields['has_poster'] && File.file?(@site.in_source_dir('assets/images', image))
      # The full description lives in the Markdown, not the truncated front matter.
      lines = page.content.lines.grep(/^> /).map { |line| line[2..].strip.delete_prefix('💡 ').gsub('**', '') }
                  .reject { |line| line.empty? || line.include?('Topic Description') }
      lines = fields['description'].to_s.split("\n") if lines.empty?
      lines.map! { |line| line.sub(/^\d+\. /, '') } if id == 'F002'
      refs = page.content.scan(/^- \[(.*?)\]\((https:\/\/[^\s]+)\)\s*$/).map do |caption, href|
        row = lines.index { |line| line == caption || line.include?(href) }
        lines << caption unless row
        { row: row || lines.size - 1, href: href }
      end
      date = Date.strptime(fields['event_date'], '%m/%d/%Y').iso8601 if fields['event_date']
      month = fields['event_month'] unless date
      if month
        Date.iso8601("#{month}-01")
        note = ['具体日期待确认，请以微信群通知为准。', 'Date to be confirmed. Check WeChat for updates.']
      elsif fields['poster_outdated']
        note = ['海报信息已过期，请以群通知为准。', 'The poster is out of date. Check WeChat for updates.']
      end
      hour = month ? fields['event_time'].to_s[/\d{1,2}:\d{2}–\d{1,2}:\d{2}/].to_s : hours(fields['event_time'])
      { id: id, name: name, date: date, month: month, hour: hour, note: note,
        route: page.url, future: page.url.start_with?('/qifa-talk/upcoming/'), group: group,
        place: pair(fields['location']), host: fields['host'].to_s, kind: pair(kind),
        image: poster ? image : '', refs: refs, copy: lines.map { |line| pair(line) } }
    end
  end
end
